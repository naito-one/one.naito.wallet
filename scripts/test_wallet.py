# build a test wallet in the one.naito.wallet export format, for the generate-*-wallet.py scripts
# every random choice comes from one seeded generator, so the same calls in the same order give the same file
# the default categories come from a reference export, any export of a wallet that has them. Their ids derive from the wallet's idKey and their path of names, the way frontend/app/lib/categories.ts derives them, so the app recognises them after import
# the ids of records validated from a planned payment derive from its idKey the way frontend/app/lib/recurrence.ts derives them, so the import recognises them
# the ids of a budget's amounts derive from its idKey the way budgetAmountId in frontend/app/lib/budgets.ts derives them
# account and label colours derive from their names the way nameColor in frontend/app/utils.ts derives them

import base64, hashlib, hmac, json, math, random, uuid
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Europe/Zurich")
UTC = timezone.utc

# a keyed category is named in the wallet's language, so its path comes from the app's template, KEYED_CATEGORY_PATHS in frontend/app/lib/categories.ts
KEYED_PATHS = {
    "transfers": "Transfers",
    "adjustments": "Adjustments",
    "debts_paid": "Financial expenses/Loan, interests",
    "debts_received": "Income/Lending, renting",
}


def iso(dt):
    return (
        dt.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S.")
        + f"{dt.astimezone(UTC).microsecond // 1000:03d}Z"
    )


def money(v):
    return f"{v:.4f}"


def oklab_to_srgb(l, a, b):
    l_, m_, s_ = (
        (l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
        (l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
        (l - 0.0894841775 * a - 1.2914855480 * b) ** 3,
    )
    linear = (
        4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
        -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
        -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_,
    )
    return [
        math.copysign(1.055 * abs(v) ** (1 / 2.4) - 0.055, v)
        if abs(v) > 0.0031308
        else 12.92 * v
        for v in linear
    ]


def srgb_to_oklab(rgb):
    r, g, b = (
        math.copysign(((abs(v) + 0.055) / 1.055) ** 2.4, v)
        if abs(v) > 0.04045
        else v / 12.92
        for v in rgb
    )
    l_, m_, s_ = (
        math.copysign(abs(x) ** (1 / 3), x)
        for x in (
            0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
            0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
            0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
        )
    )
    return (
        0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
        1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
        0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    )


def name_color(name):
    """nameColor in frontend/app/utils.ts: a hue from the FNV-1a hash of the name, brought into sRGB by the CSS Color 4 gamut mapping colorjs.io's toGamut runs"""
    h = 0x811C9DC5
    for ch in name:
        h = ((h ^ ord(ch)) * 0x01000193) & 0xFFFFFFFF
    hue = math.radians(h % 360)
    lab = lambda chroma: (0.6, chroma * math.cos(hue), chroma * math.sin(hue))
    in_gamut = lambda rgb: all(0 <= v <= 1 for v in rgb)
    clip = lambda rgb: [min(max(v, 0), 1) for v in rgb]
    delta = lambda rgb, chroma: math.dist(srgb_to_oklab(rgb), lab(chroma))
    rgb = oklab_to_srgb(*lab(0.15))
    if not in_gamut(rgb):
        rgb = clip(rgb)
        if delta(rgb, 0.15) >= 0.02:
            lo, hi, lo_in_gamut = 0, 0.15, True
            while hi - lo > 0.0001:
                chroma = (lo + hi) / 2
                current = oklab_to_srgb(*lab(chroma))
                if lo_in_gamut and in_gamut(current):
                    lo = chroma
                    continue
                rgb = clip(current)
                e = delta(rgb, chroma)
                if e < 0.02:
                    if 0.02 - e < 0.0001:
                        break
                    lo_in_gamut, lo = False, chroma
                else:
                    hi = chroma
    r, g, b = (round(v * 255) for v in clip(rgb))
    return f"#{r:02x}{g:02x}{b:02x}"


def derived_id(key, name):
    b = bytearray(hmac.new(key, name.encode(), hashlib.sha256).digest()[:16])
    b[6] = (b[6] & 0x0F) | 0x80
    b[8] = (b[8] & 0x3F) | 0x80
    return str(uuid.UUID(bytes=bytes(b)))


class TestWallet:
    """A wallet whose history runs from `start` to `end`. The file holds what it held on `export_at`, so a bank statement of the following days, written from the file made without `export_at`, continues it"""

    def __init__(self, reference_export, start, end, export_at, seed):
        self.rng = random.Random(seed)
        self.start = datetime.combine(start, time(9, 30), ZONE)
        self.now = datetime.combine(end, time(17, 0), ZONE)
        self.export = datetime.combine(export_at or end, time(17, 0), ZONE)
        self.years = range(self.start.year, self.now.year + 1)
        self.accounts, self.labels, self.records, self.record_labels = [], [], [], []
        self.debts, self.planned, self.planned_entries, self.planned_labels, self.planned_shares = [], [], [], [], []
        self.budgets, self.budget_labels, self.budget_amounts = [], [], []
        # value of one unit of each account's currency in the wallet's
        self.rate = {}

        ref = json.load(open(reference_export))["data"]["contents"]
        self.key = self.rng.randbytes(32)
        ref_by_id = {c["id"]: c for c in ref["categories"]}

        def path_of(c):
            if c.get("key"):
                return KEYED_PATHS[c["key"]]
            parent = ref_by_id.get(c.get("categoryId"))
            return path_of(parent) + "/" + c["name"] if parent else c["name"]

        ids = {c["id"]: derived_id(self.key, "category:" + path_of(c)) for c in ref["categories"]}
        self.categories = []
        for c in ref["categories"]:
            row = {"id": ids[c["id"]]}
            if c.get("categoryId"):
                row["categoryId"] = ids[c["categoryId"]]
            row.update(name=c["name"], color=c["color"], icon=c["icon"])
            if c.get("key"):
                row["key"] = c["key"]
            self.categories.append(row)
        self.by_name = {}
        for c in self.categories:
            self.by_name.setdefault(c["name"], c["id"])
        self.by_key = {c["key"]: c["id"] for c in self.categories if c.get("key")}

    def uid(self):
        return str(uuid.UUID(bytes=self.rng.randbytes(16), version=4))

    def category(self, name):
        """Id of the first category named `name`"""
        return self.by_name[name]

    def add_category(self, name, parent, icon, color=None):
        """Add a category the user made themselves, under the category named `parent` and in its colour, or at the root in `color`. Returns its id"""
        row = {"id": self.uid()}
        if parent:
            row["categoryId"] = self.category(parent)
            color = next(c["color"] for c in self.categories if c["id"] == row["categoryId"])
        row.update(name=name, color=color, icon=icon)
        self.categories.append(row)
        self.by_name.setdefault(name, row["id"])
        return row["id"]

    def add_account(self, name, created, currency="CHF", rate=1, color=None):
        """Add an account. `rate` is the value of one unit of `currency` in the wallet's currency. `color` replaces the one derived from its name. Returns its id"""
        row = {"id": self.uid(), "name": name, "color": color or name_color(name), "currency": currency}
        if rate != 1:
            row["rate"] = str(rate)
        row["created"] = iso(created)
        self.accounts.append(row)
        self.rate[row["id"]] = rate
        return row["id"]

    def add_label(self, name, created):
        self.labels.append({"id": self.uid(), "name": name, "color": name_color(name), "created": iso(created)})
        return self.labels[-1]["id"]

    def label(self, name):
        return next(l["id"] for l in self.labels if l["name"] == name)

    def created_for(self, dt):
        c = dt + timedelta(minutes=self.rng.randint(1, 600))
        return iso(min(c, self.now))

    def add(self, account, category, value, dt, description=None, payee=None, labels=(), shares=(), share_id=None, **extra):
        """Add a record. Left out before the start. `value` is my part, and each of `shares` is a (debt id, value) split with that debt, negative when the person owes me. `share_id(debt_id)` returns the id of the share on that debt, random when unset"""
        if dt < self.start:
            return
        row = {
            "id": extra.pop("id", None) or self.uid(),
            "accountId": account,
            "categoryId": category,
        }
        row.update(extra)
        row["value"] = money(value)
        if payee:
            row["payee"] = payee
        if description:
            row["description"] = description
        row["datetime"] = iso(dt)
        row["created"] = self.created_for(dt)
        self.records.append(row)
        for l in labels:
            self.record_labels.append({"id": self.uid(), "recordId": row["id"], "labelId": self.label(l)})
        for debt_id, share in shares:
            person = next(d["payee"] for d in self.debts if d["id"] == debt_id)
            share_category = self.by_key["debts_paid" if share < 0 else "debts_received"]
            self.add(account, share_category, share, dt, description, person, labels, id=share_id and share_id(debt_id), debtId=debt_id, shareOf=row["id"])

    def spend(self, account, category, value, dt, description=None, payee=None, labels=()):
        """Add a record typed in by hand, so with more or less detail. People are not consistent"""
        if description and payee:
            roll = self.rng.random()
            if roll < 0.2:
                description = None
            elif roll < 0.28:
                payee = None
        self.add(account, category, value, dt, description, payee, labels)

    def transfer(self, src, dst, amount, dt, description=None):
        """Move `amount` in the currency of `src`. Returns what `dst` receives in its own"""
        a, b = self.uid(), self.uid()
        received = round(amount * self.rate[src] / self.rate[dst], 2)
        transfers = self.by_key["transfers"]
        self.add(src, transfers, -amount, dt, description, id=a, transferId=b)
        self.add(dst, transfers, received, dt, description, id=b, transferId=a)
        return received

    def balance(self, account, day, through=None):
        cut = iso(through or datetime(day.year, day.month, day.day, 23, 59, tzinfo=ZONE))
        return sum(float(r["value"]) for r in self.records if r["accountId"] == account and r["datetime"] <= cut)

    def at(self, day, hour=None, minute=None):
        """Local time on `day`, random daytime unless given"""
        h = hour if hour is not None else self.rng.choice([8, 9, 11, 12, 12, 13, 16, 17, 17, 18, 18, 19, 20])
        m = minute if minute is not None else self.rng.randint(0, 59)
        return datetime(day.year, day.month, day.day, h, m, tzinfo=ZONE)

    def first_after_start(self, day, month=None):
        """First date after the start falling on `day` of the month, and in `month` if given"""
        d = self.start.date() + timedelta(days=1)
        while d.day != day or (month and d.month != month):
            d += timedelta(days=1)
        return d

    def occurrences(self, start, rule):
        if not rule:
            return [start]
        parts = dict(p.split("=") for p in rule.split(";"))
        step = 12 if parts["FREQ"] == "YEARLY" else int(parts.get("INTERVAL", 1))
        count = int(parts.get("COUNT", 10_000))
        out, i = [], 0
        while len(out) < count:
            m = start.month - 1 + step * i
            d = start.replace(year=start.year + m // 12, month=m % 12 + 1)
            if d > self.now:
                break
            out.append(d)
            i += 1
        return out

    def plan(self, description, account, category, value, start, rule, payee=None, auto=False, labels=(), skip=(), amounts=None, shares=()):
        """Add a planned payment and the records validated from it. `skip` holds the months, as YYYY-MM, whose occurrence was skipped. `amounts` gives the value of a date when it varies. `shares` splits each occurrence with debts, as in `add`"""
        key = self.rng.randbytes(32)
        pid = self.uid()
        start = datetime(start.year, start.month, start.day, 12, 0, tzinfo=ZONE)
        row = {
            "id": pid,
            "accountId": account,
            "categoryId": category,
            "value": money(value),
            "description": description,
        }
        if payee:
            row["payee"] = payee
        row["startDate"] = iso(start)
        if rule:
            row["recurrenceRule"] = rule
        row.update(
            timezone="Europe/Zurich",
            autoValidate=auto,
            idKey=base64.b64encode(key).decode(),
            created=iso(min(self.start + timedelta(days=self.rng.randint(0, 3), hours=1), start - timedelta(days=2))),
        )
        self.planned.append(row)
        for l in labels:
            self.planned_labels.append({"id": self.uid(), "plannedId": pid, "labelId": self.label(l)})
        for debt_id, share in shares:
            self.planned_shares.append({"id": self.uid(), "plannedId": pid, "debtId": debt_id, "value": money(share)})
        for date_ in self.occurrences(start, rule):
            stamp = iso(date_)
            if stamp[:7] in skip:
                self.planned_entries.append({"id": derived_id(key, "entry:" + stamp), "plannedId": pid, "plannedDate": stamp})
                continue
            v = amounts(date_) if amounts else value
            # the ids the app gives the record and shares of an occurrence it validates
            self.add(
                account, category, v, date_, description, payee, labels, shares,
                lambda debt_id, stamp=stamp: derived_id(key, f"share:{debt_id}:{stamp}"),
                id=derived_id(key, "records:" + stamp), plannedId=pid,
            )

    def add_budget(self, name, start, rule, amounts, end=None, category=None, labels=(), income=False, record_value=None, created=None):
        """Add a budget. `start` and `end` are local days: the start of its first period, and the end of its last, excluded. A `rule` of None makes a single period. `amounts` holds (local day, positive value) pairs, each day the start of a period. Returns its id"""
        key = self.rng.randbytes(32)
        bid = self.uid()
        midnight = lambda d: datetime(d.year, d.month, d.day, tzinfo=ZONE)
        row = {"id": bid}
        if category:
            row["categoryId"] = category
        if name:
            row["name"] = name
        row["income"] = income
        if record_value:
            row["recordValue"] = money(record_value)
        row["startDate"] = iso(midnight(start))
        if rule:
            row["recurrenceRule"] = rule
        row["timezone"] = "Europe/Zurich"
        if end:
            row["endDate"] = iso(midnight(end))
        row.update(
            idKey=base64.b64encode(key).decode(),
            created=iso(created or min(self.now, midnight(start) + timedelta(days=self.rng.randint(0, 3), hours=20))),
        )
        self.budgets.append(row)
        for l in labels:
            self.budget_labels.append({"id": self.uid(), "budgetId": bid, "labelId": self.label(l)})
        for day, value in amounts:
            stamp = iso(midnight(day))
            self.budget_amounts.append({"id": derived_id(key, "amount:" + stamp), "budgetId": bid, "from": stamp, "value": money(value)})
        return bid

    def spent(self, start, end, category=None, labels=(), income=False):
        """Get the total of the records a budget on `category` and `labels` counts, from local day `start` to `end`, excluded, as a positive amount. Records match the way budgetMatcher in frontend/app/lib/budgets.ts matches them"""
        within = {category}
        while category and (more := {c["id"] for c in self.categories if c.get("categoryId") in within} - within):
            within |= more
        label_ids = {self.label(l) for l in labels}
        labelled = {}
        for l in self.record_labels:
            labelled.setdefault(l["recordId"], set()).add(l["labelId"])
        excluded = {self.by_key["transfers"], self.by_key["adjustments"]}
        frm, to = (iso(datetime(d.year, d.month, d.day, tzinfo=ZONE)) for d in (start, end))
        total = sum(
            float(r["value"])
            for r in self.records
            if frm <= r["datetime"] < to
            and (float(r["value"]) > 0) == income
            and r["categoryId"] not in excluded
            and (not category or r["categoryId"] in within)
            and (not label_ids or labelled.get(r["id"], set()) & label_ids)
        )
        return abs(total)

    def yearly_amounts(self, start, months, step, **match):
        """Get one budget amount per calendar year from `start`: what the records `spent` matches came to that year per `months` months, rounded up to `step`. A year with the same amount as the year before adds none"""
        amounts = []
        for y in range(start.year, self.now.year + 1):
            frm, to = max(start, date(y, 1, 1)), min(date(y + 1, 1, 1), self.now.date().replace(day=1))
            length = (to.year - frm.year) * 12 + to.month - frm.month
            if length < 1:
                continue
            value = math.ceil(self.spent(frm, to, **match) / length * months / step) * step
            if not amounts or amounts[-1][1] != value:
                amounts.append((frm, value))
        return amounts

    def new_debt(self, person, description, created, closed=False):
        """Add a debt without records. Returns its id. The file leaves it out until a record or a planned payment is on it"""
        d = {"id": self.uid(), "payee": person, "description": description, "closed": closed, "created": iso(created)}
        self.debts.append(d)
        return d["id"]

    def debt(self, person, description, closed, rows):
        """Add a debt with its records, each an (account, datetime, value, description). Left out if it started before the start. Returns its id"""
        if rows[0][1] < self.start:
            return None
        debt_id = self.new_debt(person, description, rows[0][1], closed)
        for acc, dt, value, desc in rows:
            self.add(acc, self.by_key["debts_paid" if value < 0 else "debts_received"], value, dt, desc, person, debtId=debt_id)
        return debt_id

    def write(self, output_file, name):
        """Write the export as it was on the export date, then print the balances each quarter, at the end, and the lowest each account reached"""
        export = iso(self.export)
        self.records.sort(key=lambda r: r["datetime"])
        records = [dict(r, created=min(r["created"], export)) for r in self.records if r["datetime"] <= export]
        kept = {r["id"] for r in records}
        record_labels = [l for l in self.record_labels if l["recordId"] in kept]
        planned = [p for p in self.planned if p["created"] <= export]
        kept = {p["id"] for p in planned}
        planned_labels = [l for l in self.planned_labels if l["plannedId"] in kept]
        planned_shares = [r for r in self.planned_shares if r["plannedId"] in kept]
        # a debt is in the file once a record or a planned payment is on it, and closed only if it was settled by the export
        used_debts = {r["debtId"] for r in records if "debtId" in r} | {r["debtId"] for r in planned_shares}
        open_debts = {r["debtId"] for r in self.records if r["datetime"] > export and "debtId" in r}
        debts = [dict(d, closed=d["closed"] and d["id"] not in open_debts) for d in self.debts if d["id"] in used_debts]
        planned_entries = [e for e in self.planned_entries if e["plannedId"] in kept and e["plannedDate"] <= export]
        labels = [l for l in self.labels if l["created"] <= export]
        budgets = [b for b in self.budgets if b["created"] <= export]
        kept = {b["id"] for b in budgets}
        budget_labels = [l for l in self.budget_labels if l["budgetId"] in kept]
        # the user sets an amount when its period starts, so a later amount isn't in the file yet. The first amount comes with the budget
        budget_amounts = [a for a in self.budget_amounts if a["budgetId"] in kept and (a["from"] <= export or a["from"] == next(b["startDate"] for b in budgets if b["id"] == a["budgetId"]))]

        wallet = {
            "id": self.uid(),
            "idKey": base64.b64encode(self.key).decode(),
            "name": name,
            "currency": "CHF",
            "created": iso(self.start - timedelta(minutes=5)),
        }
        out = {
            "formatName": "one.naito.wallet",
            "formatVersion": 1,
            "exportedAt": export,
            "data": {
                "wallet": wallet,
                "contents": {
                    "accounts": self.accounts,
                    "categories": self.categories,
                    "labels": labels,
                    "debts": debts,
                    "planned": planned,
                    "planned_entries": planned_entries,
                    "planned_labels": planned_labels,
                    "planned_shares": planned_shares,
                    "records": records,
                    "record_labels": record_labels,
                    "budgets": budgets,
                    "budget_labels": budget_labels,
                    "budget_amounts": budget_amounts,
                },
            },
        }
        json.dump(out, open(output_file, "w"), ensure_ascii=False, indent=2)

        names = {a["id"]: a["name"] for a in self.accounts}
        bal = {n: 0.0 for n in names.values()}
        lowest = dict(bal)
        quarter = None
        for r in records:
            if r["datetime"][:7] != quarter and r["datetime"][5:7] in ("01", "04", "07", "10"):
                quarter = r["datetime"][:7]
                print(quarter, {k: round(v, 2) for k, v in bal.items()})
            n = names[r["accountId"]]
            bal[n] += float(r["value"])
            lowest[n] = min(lowest[n], bal[n])
        print("end", {k: round(v, 2) for k, v in bal.items()}, "records", len(records), "debts", len(debts), "budgets", len(budgets))
        print("lowest", {k: round(v, 2) for k, v in lowest.items()})
