#!/usr/bin/env python3
# generate an anonymised test wallet in the one.naito.wallet export format, seeded so every run gives the same file
# the wallet ends on 2026-11-16 and starts --months before. Planned payments and yearly events repeat over every year in range; one-off events keep their dates and are left out when they fall before the start
# the default categories come from <reference-export>, any export of a wallet that has them. Their ids derive from the wallet's idKey and their path of names, the way frontend/app/lib/categories.ts derives them, so the app recognises them after import
# the ids of records validated from a planned payment derive from its idKey the way frontend/app/lib/recurrence.ts derives them, so the import recognises them
# --income multiplies every amount earned, salary and side jobs alike
# --expenses below 1 makes discretionary spending (eating out, bars, shopping, culture) less frequent and grocery baskets slightly smaller, never cheaper. Fixed bills and one-off events stay
# usage: python3 scripts/generate-test-wallet.py <reference-export> <output-file> [--months 24] [--income 1] [--expenses 1]

import argparse, base64, hashlib, hmac, json, math, random, uuid
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

parser = argparse.ArgumentParser()
parser.add_argument("reference_export")
parser.add_argument("output_file")
parser.add_argument("--months", type=int, default=24)
parser.add_argument("--income", type=float, default=1)
parser.add_argument("--expenses", type=float, default=1)
args = parser.parse_args()
# how often discretionary spending happens, and how much of a necessity is bought
WANTS = args.expenses
NEEDS = 1 - (1 - args.expenses) * 0.25

ZONE = ZoneInfo("Europe/Zurich")
UTC = timezone.utc
NOW = datetime(2026, 11, 16, 17, 0, tzinfo=ZONE)
_y, _m = divmod(NOW.year * 12 + NOW.month - 1 - args.months, 12)
START = datetime(_y, _m + 1, NOW.day, 9, 30, tzinfo=ZONE)
YEARS = range(START.year, NOW.year + 1)
rng = random.Random(20261116)


def uid():
    return str(uuid.UUID(bytes=rng.randbytes(16), version=4))


def iso(dt):
    return (
        dt.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S.")
        + f"{dt.astimezone(UTC).microsecond // 1000:03d}Z"
    )


def money(v):
    return f"{v:.4f}"


def chf(lo, hi, step=0.05):
    return round(round(rng.uniform(lo, hi) / step) * step, 2)


def earn(v):
    return round(round(v * args.income / 0.05) * 0.05, 2)


def derived_id(key, name):
    b = bytearray(hmac.new(key, name.encode(), hashlib.sha256).digest()[:16])
    b[6] = (b[6] & 0x0F) | 0x80
    b[8] = (b[8] & 0x3F) | 0x80
    return str(uuid.UUID(bytes=bytes(b)))


def first_after_start(day, month=None):
    """First date after START falling on `day` of the month, and in `month` if given"""
    d = START.date() + timedelta(days=1)
    while d.day != day or (month and d.month != month):
        d += timedelta(days=1)
    return d


ref = json.load(open(args.reference_export))["data"]["contents"]

WALLET_KEY = rng.randbytes(32)

# default categories, with ids derived from their path
ref_by_id = {c["id"]: c for c in ref["categories"]}


# a keyed category is named in the wallet's language, so its path comes from the app's template, KEYED_CATEGORY_PATHS in frontend/app/lib/categories.ts
KEYED_PATHS = {
    "transfers": "Transfers",
    "adjustments": "Adjustments",
    "debts_paid": "Financial expenses/Loan, interests",
    "debts_received": "Income/Lending, renting",
}


def path_of(c):
    if c.get("key"):
        return KEYED_PATHS[c["key"]]
    parent = ref_by_id.get(c.get("categoryId"))
    return path_of(parent) + "/" + c["name"] if parent else c["name"]


cat_ids = {
    c["id"]: derived_id(WALLET_KEY, "category:" + path_of(c)) for c in ref["categories"]
}
categories = []
for c in ref["categories"]:
    row = {"id": cat_ids[c["id"]]}
    if c.get("categoryId"):
        row["categoryId"] = cat_ids[c["categoryId"]]
    row.update(name=c["name"], color=c["color"], icon=c["icon"])
    if c.get("key"):
        row["key"] = c["key"]
    categories.append(row)
by_name = {}
for c in categories:
    by_name.setdefault(c["name"], c["id"])
by_key = {c["key"]: c["id"] for c in categories if c.get("key")}
C = lambda name: by_name[name]
TRANSFER, ADJUST, PAID, RECEIVED = (
    by_key["transfers"],
    by_key["adjustments"],
    by_key["debts_paid"],
    by_key["debts_received"],
)

accounts = [
    {
        "id": uid(),
        "name": "Cash",
        "color": "#A929C9",
        "currency": "CHF",
        "created": iso(START),
    },
    {
        "id": uid(),
        "name": "PostFinance",
        "color": "#E5AC2C",
        "currency": "CHF",
        "created": iso(START + timedelta(minutes=1)),
    },
    {
        "id": uid(),
        "name": "Paypal",
        "color": "#1c71d8",
        "currency": "CHF",
        "created": iso(START + timedelta(minutes=2)),
    },
]
CASH, PF, PP = (a["id"] for a in accounts)

labels = [
    {"id": uid(), "name": n, "color": col, "created": iso(START + timedelta(minutes=3))}
    for n, col in [
        ("Side jobs", "#26C6DA"),
        ("Holidays", "#00AA70"),
        ("Gaming PC", "#26C6DA"),
        ("Festival", "#00AA70"),
        ("Moving", "#364933"),
    ]
]
L = {l["name"]: l["id"] for l in labels}

records, record_labels, debts, planned, planned_entries, planned_labels = (
    [],
    [],
    [],
    [],
    [],
    [],
)


def created_for(dt):
    c = dt + timedelta(minutes=rng.randint(1, 600))
    return iso(min(c, NOW))


def add(account, category, value, dt, description=None, payee=None, labels=(), **extra):
    """Add a record. Left out before START"""
    if dt < START:
        return
    row = {
        "id": extra.pop("id", None) or uid(),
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
    row["created"] = created_for(dt)
    records.append(row)
    for l in labels:
        record_labels.append({"id": uid(), "recordId": row["id"], "labelId": L[l]})


def spend(account, category, value, dt, description=None, payee=None, labels=()):
    """Add a record typed in by hand, so with more or less detail. People are not consistent"""
    if description and payee:
        roll = rng.random()
        if roll < 0.2:
            description = None
        elif roll < 0.28:
            payee = None
    add(account, category, value, dt, description, payee, labels)


def transfer(src, dst, amount, dt, description=None):
    a, b = uid(), uid()
    add(src, TRANSFER, -amount, dt, description, id=a, transferId=b)
    add(dst, TRANSFER, amount, dt, description, id=b, transferId=a)


def balance(account, day, through=None):
    cut = iso(through or datetime(day.year, day.month, day.day, 23, 59, tzinfo=ZONE))
    return sum(
        float(r["value"])
        for r in records
        if r["accountId"] == account and r["datetime"] <= cut
    )


def at(day, hour=None, minute=None):
    """Local time on `day`, random daytime unless given"""
    h = (
        hour
        if hour is not None
        else rng.choice([8, 9, 11, 12, 12, 13, 16, 17, 17, 18, 18, 19, 20])
    )
    m = minute if minute is not None else rng.randint(0, 59)
    return datetime(day.year, day.month, day.day, h, m, tzinfo=ZONE)


# --- planned payments -------------------------------------------------------
# a record made from a planned payment doesn't show its name, so each one says what it is in its payee or its description
# a payee is set only where the user could have picked another one. Taxes, Serafe or the half-fare travelcard can only go to one place


def occurrences(start, rule):
    if not rule:
        return [start]
    parts = dict(p.split("=") for p in rule.split(";"))
    step = 12 if parts["FREQ"] == "YEARLY" else int(parts.get("INTERVAL", 1))
    count = int(parts.get("COUNT", 10_000))
    out, i = [], 0
    while len(out) < count:
        m = start.month - 1 + step * i
        d = start.replace(year=start.year + m // 12, month=m % 12 + 1)
        if d > NOW:
            break
        out.append(d)
        i += 1
    return out


def plan(
    name,
    account,
    category,
    value,
    start,
    rule,
    payee=None,
    description=None,
    auto=False,
    labels=(),
    skip=(),
    amounts=None,
):
    key = rng.randbytes(32)
    pid = uid()
    start = datetime(start.year, start.month, start.day, 12, 0, tzinfo=ZONE)
    row = {
        "id": pid,
        "accountId": account,
        "categoryId": category,
        "name": name,
        "value": money(value),
    }
    if payee:
        row["payee"] = payee
    if description:
        row["description"] = description
    row["startDate"] = iso(start)
    if rule:
        row["recurrenceRule"] = rule
    row.update(
        timezone="Europe/Zurich",
        autoValidate=auto,
        idKey=base64.b64encode(key).decode(),
        created=iso(
            min(
                START + timedelta(days=rng.randint(0, 3), hours=1),
                start - timedelta(days=2),
            )
        ),
    )
    planned.append(row)
    for l in labels:
        planned_labels.append({"id": uid(), "plannedId": pid, "labelId": L[l]})
    for date_ in occurrences(start, rule):
        stamp = iso(date_)
        if stamp[:7] in skip:
            planned_entries.append(
                {
                    "id": derived_id(key, "entry:" + stamp),
                    "plannedId": pid,
                    "plannedDate": stamp,
                }
            )
            continue
        v = amounts(date_) if amounts else value
        add(
            account,
            category,
            v,
            date_,
            description,
            payee,
            labels,
            id=derived_id(key, "records:" + stamp),
            plannedId=pid,
        )


def yearly_plans(
    name, category, latest, rise, month, day, months_left, payee=None, description=None
):
    """One plan per calendar year, as when a price changes each January. The last one stays open

    Under three months left in the first year join the next year's plan"""
    carried = 0
    for y in YEARS:
        start = max(date(y, month, day), first_after_start(day))
        last_month = month + months_left - 1
        if start.year != y or start.month > last_month:
            continue
        count = last_month - start.month + 1
        if y == START.year and count < 3 and y < NOW.year:
            carried = count
            continue
        if carried:
            start, count = first_after_start(day), count + carried
            carried = 0
        value = -round(round(latest / rise ** (NOW.year - y) / 0.05) * 0.05, 2)
        rule = (
            "FREQ=MONTHLY"
            if y == NOW.year and months_left == 12
            else f"FREQ=MONTHLY;COUNT={count}"
        )
        named = name if y == NOW.year else f"{name} {y}"
        plan(
            named,
            PF,
            C(category),
            value,
            start,
            rule,
            payee,
            description.format(y) if description else None,
        )


salary = lambda d: earn(2432.10 / 1.02 ** (NOW.year - d.year))
plan(
    "Rent",
    PF,
    C("Rent"),
    -820,
    first_after_start(1),
    "FREQ=MONTHLY",
    "Immo Lindenweg AG",
    "Room rent",
)
yearly_plans(
    "Health insurance",
    "Insurances",
    361.75,
    1.069,
    1,
    1,
    12,
    "Helvetia Care",
    "Basic health insurance",
)
plan(
    "Internet",
    PF,
    C("Internet"),
    -49.90,
    first_after_start(28),
    "FREQ=MONTHLY",
    "Swisscom",
    "Home fibre, my share",
    auto=True,
)
plan(
    "Phone plan",
    PF,
    C("Phone, cell phone"),
    -29.95,
    first_after_start(20),
    "FREQ=MONTHLY",
    "Salt",
    auto=True,
)
plan(
    "Bank package",
    PF,
    C("Charges, Fees"),
    -5,
    first_after_start(28),
    "FREQ=MONTHLY",
    description="Account package",
    auto=True,
)
plan(
    "Spotify",
    PP,
    C("Books, audio, subscriptions"),
    -12.95,
    first_after_start(3),
    "FREQ=MONTHLY",
    "Spotify",
    auto=True,
)
plan(
    "Gym",
    PF,
    C("Active sport, fitness"),
    -69,
    first_after_start(5),
    "FREQ=MONTHLY",
    "Fitpoint",
    "Gym membership",
    skip={f"{y}-08" for y in YEARS} | {f"{y}-07" for y in YEARS if y % 2},
)
yearly_plans(
    "Tax installment", "Taxes", 130, 1.13, 2, 10, 10, description="Tax installment {}"
)
plan(
    "Serafe",
    PF,
    C("TV, streaming"),
    -335,
    first_after_start(14, 2),
    "FREQ=YEARLY",
    description="Radio and TV fee",
)
plan(
    "Household insurance",
    PF,
    C("Property insurance"),
    -184.60,
    first_after_start(1, 3),
    "FREQ=YEARLY",
    "La Mobilière",
    "Household contents and liability",
)
plan(
    "Half-fare travelcard",
    PF,
    C("Public transport"),
    -190,
    first_after_start(8, 4),
    "FREQ=YEARLY",
    description="Half-fare travelcard",
)
plan(
    "Salary",
    PF,
    C("Wage, invoices"),
    salary(NOW),
    first_after_start(25),
    "FREQ=MONTHLY",
    "Bergmann Books AG",
    "Salary 60%",
    auto=True,
    amounts=salary,
)
plan(
    "13th salary",
    PF,
    C("Wage, invoices"),
    salary(NOW),
    first_after_start(20, 12),
    "FREQ=YEARLY",
    "Bergmann Books AG",
    auto=True,
    amounts=salary,
)
plan(
    f"Final tax bill {NOW.year - 1}",
    PF,
    C("Taxes"),
    -412.80,
    date(NOW.year, 12, 15),
    None,
)
plan(
    "Dentist",
    PF,
    C("Health care, doctor"),
    -286.50,
    NOW.date() + timedelta(days=16),
    None,
    "Dr. Keller dental practice",
    "Check-up and filling",
)

# --- opening balances -------------------------------------------------------
add(CASH, ADJUST, 85.40, START, "Opening balance")
add(PF, ADJUST, 3412.65, START + timedelta(minutes=1), "Opening balance")
add(PP, ADJUST, 23.10, START + timedelta(minutes=2), "Opening balance")


# --- lending to help out ----------------------------------------------------
def debt(friend, description, closed, rows):
    """Left out if it started before START"""
    if rows[0][1] < START:
        return
    d = {
        "id": uid(),
        "payee": friend,
        "description": description,
        "closed": closed,
        "created": iso(rows[0][1]),
    }
    debts.append(d)
    for acc, dt, value, desc in rows:
        add(
            acc,
            PAID if value < 0 else RECEIVED,
            value,
            dt,
            desc,
            friend,
            debtId=d["id"],
        )


debt(
    "Jonas",
    "Lent for his rent",
    True,
    [
        (PF, at(date(2025, 3, 2), 19, 12), -400, "Lent money for rent"),
        (PF, at(date(2025, 3, 28), 18, 40), 150, "First payback"),
        (PF, at(date(2025, 4, 27), 9, 5), 150, None),
        (CASH, at(date(2025, 5, 30), 22, 10), 100, "Rest in cash"),
    ],
)
debt(
    "Chloé",
    "Concert ticket",
    True,
    [
        (PF, at(date(2025, 6, 4), 20, 15), -69, "Bought her ticket"),
        (PF, at(date(2025, 6, 21), 23, 2), 69, "TWINT"),
    ],
)
debt(
    "Sam",
    "Flight to Lisbon",
    True,
    [
        (PP, at(date(2025, 7, 1), 21, 30), -184.60, None),
        (PF, at(date(2025, 7, 25), 12, 3), 184.60, None),
    ],
)
debt(
    "Leo",
    "Help with car repair",
    False,
    [
        (PF, at(date(2026, 9, 14), 17, 48), -300, None),
        (PF, at(date(2026, 10, 30), 18, 20), 100, "First payback"),
    ],
)
debt(
    "Mia",
    "Festival pass",
    False,
    [
        (PF, at(date(2026, 6, 2), 13, 0), 120, "She lent me the money for the pass"),
        (PF, at(date(2026, 7, 26), 10, 30), -60, "Half of it"),
    ],
)

# --- events -----------------------------------------------------------------
E = lambda acc, cat, v, y, m, d, h, mi, desc, payee=None, labels=(): spend(
    acc, C(cat), v, datetime(y, m, d, h, mi, tzinfo=ZONE), desc, payee, labels
)
# every year
for y in YEARS:
    E(CASH, "Gifts", 150, y, 12, 24, 19, 30, "Christmas money", "Grandparents")
    for i, who in enumerate(["Mum", "Brother", "Mia", "Sam"]):
        E(
            PF if i % 2 else PP,
            "Charity, gifts",
            -chf(25, 70),
            y,
            12,
            10 + i * 3,
            20,
            15,
            rng.choice(
                [f"Christmas present for {who}", f"Present {who}", "Christmas present"]
            ),
        )
    E(CASH, "Gifts", 100, y, 4, 17, 18, 0, "Birthday money", "Grandma")
    E(PF, "Life events", -chf(80, 140), y, 4, 19, 22, 30, "Birthday drinks round")
    E(
        PF,
        "Charity, gifts",
        -chf(30, 60),
        y,
        9,
        8,
        18,
        10,
        "Present for Jonas' birthday",
    )
    E(
        PF,
        "Culture, sport events",
        -239,
        y,
        2,
        20,
        12,
        0,
        "Festival pass",
        "Paléo",
        ["Festival"],
    )
    for d, v, desc in [
        (22, -46.50, "Food and drinks"),
        (23, -58.20, None),
        (24, -39.80, "Food and drinks"),
        (25, -22, "Merch"),
    ]:
        E(
            CASH if d % 2 else PF,
            "Bar, cafe" if desc != "Merch" else "Clothes, shoes",
            v,
            y,
            7,
            d,
            22,
            0,
            desc,
            None,
            ["Festival"],
        )
    ski = date(y, 1, 11) + timedelta(days=28 * (y % 2))
    E(
        PF,
        "Active sport, fitness",
        -62,
        y,
        ski.month,
        ski.day,
        8,
        45,
        "Ski day pass",
        None,
    )
    E(PF, "Rentals", -45, y, ski.month, ski.day, 9, 0, "Ski rental", None)
# once
E(
    PF,
    "Refunds (tax, purchase)",
    214.35,
    2025,
    6,
    18,
    10,
    0,
    "Doctor bills refund",
    "Helvetia Care",
)
E(
    PF,
    "Refunds (tax, purchase)",
    64.90,
    2026,
    2,
    3,
    15,
    0,
    "Returned headphones",
    "Digitec",
)
E(
    PF,
    "Health care, doctor",
    -186.20,
    2025,
    5,
    22,
    10,
    30,
    "GP visit and blood test",
    "Health centre",
)
E(PF, "Health care, doctor", -94.35, 2026, 3, 9, 9, 15, "Physiotherapy", "Physio Plus")
E(
    PF,
    "Education, development",
    -290,
    2025,
    9,
    15,
    19,
    0,
    "Evening course in photo editing",
    "Migros Klubschule",
    ["Side jobs"],
)
E(
    PP,
    "Electronics, accessories",
    -489,
    2025,
    10,
    4,
    21,
    40,
    "Second-hand camera body",
    "Ricardo",
    ["Side jobs"],
)
# gaming PC, built over a few months
for y, m, d, part, v in [
    (2025, 1, 18, "Graphics card", -549),
    (2025, 1, 25, "CPU and motherboard", -389.90),
    (2025, 2, 8, "RAM 32 GB", -94.90),
    (2025, 2, 8, "Power supply", -109),
    (2025, 2, 15, "Case and fans", -126.50),
    (2025, 2, 22, "NVMe SSD 2 TB", -139),
]:
    E(PF, "Electronics, accessories", v, y, m, d, 20, 5, part, "Digitec", ["Gaming PC"])
E(PP, "Sale", 180, 2025, 3, 2, 14, 0, "Old laptop", "Ricardo", ["Gaming PC"])
# summer 2025 in Lisbon
for cat, acc, v, d, h, desc, payee in [
    ("Holiday, trips, hotels", PF, -312, 14, 23, "Hostel 6 nights", "Hostelworld"),
    ("Restaurant, fast-food", PF, -38.60, 15, 20, "Dinner in Alfama", None),
    ("Restaurant, fast-food", PF, -24.10, 16, 13, None, "Pastéis de Belém"),
    ("Bar, cafe", CASH, -31.50, 16, 23, "Drinks in Bairro Alto", None),
    ("Long distance", PF, -18.40, 17, 10, "Train to Sintra", None),
    ("Culture, sport events", PF, -14, 17, 13, "Pena Palace", None),
    ("Restaurant, fast-food", PF, -42.80, 18, 21, "Seafood dinner", None),
    ("Holiday, trips, hotels", PF, -36, 19, 15, "Surf lesson", None),
    ("Clothes, shoes", PF, -29.90, 19, 17, "T-shirt", None),
]:
    E(acc, cat, v, 2025, 7, d, h, 30, desc, payee, ["Holidays"])
E(
    PP,
    "Long distance",
    -184.60,
    2025,
    7,
    1,
    21,
    25,
    "Flights to Lisbon",
    "easyJet",
    ["Holidays"],
)
# summer 2026 road trip in Italy
for cat, acc, v, d, desc in [
    ("Rentals", PF, -96, 8, "Car rental, my share"),
    ("Fuel, electricity", PF, -48.70, 8, None),
    ("Holiday, trips, hotels", PP, -268, 9, "Airbnb in Liguria, my share"),
    ("Restaurant, fast-food", PF, -34.50, 9, "Trattoria"),
    ("Groceries", PF, -41.20, 10, None),
    ("Restaurant, fast-food", PF, -27.80, 11, "Pizza by the sea"),
    ("Parking", CASH, -12, 11, "Portofino"),
    ("Fuel, electricity", PF, -52.30, 12, None),
    ("Restaurant, fast-food", PF, -45, 12, "Last dinner"),
]:
    E(acc, cat, v, 2026, 8, d, 19, 10, desc, None, ["Holidays"])
# moved to a bigger room in the same flatshare
E(
    PF,
    "Home, garden",
    -342.85,
    2026,
    4,
    4,
    15,
    20,
    "Bed frame, mattress and shelves",
    "IKEA",
    ["Moving"],
)
E(PF, "Rentals", -89, 2026, 4, 4, 9, 0, "Van", "Mobility", ["Moving"])
E(
    PF,
    "Restaurant, fast-food",
    -64,
    2026,
    4,
    4,
    19,
    40,
    "Pizzas for the friends who helped",
    None,
    ["Moving"],
)
add(CASH, ADJUST, -7.35, datetime(2025, 11, 2, 12, 0, tzinfo=ZONE), "Cash recount")

# --- day-to-day -------------------------------------------------------------
# (payee, description), either may be missing
GROCERS = ["Coop", "Migros", "Denner", "Lidl", "Aldi", "Migros", "Coop"]
GROCERY_DETAILS = [
    "BBQ supplies",
    "Snacks for game night",
    "Cleaning products",
    "Raclette cheese",
    "Drinks for the party",
    "Big shop",
]
FOOD = [
    (None, "Kebab", 13, 17),
    ("Pizzeria Da Gino", None, 22, 34),
    ("McDonald's", None, 11, 19),
    (None, "Thai takeaway", 17, 24),
    (None, "Sushi with colleagues", 28, 45),
    ("Holy Cow", "Burger", 21, 31),
    (None, "Canteen", 11, 15),
    ("Pizzeria Da Gino", "Pizza with Sam", 22, 34),
]
BARS = [
    (None, "Coffee", 4.5, 7),
    (None, "Beers after work", 14, 32),
    ("Café du Pont", None, 18, 45),
    ("Starbucks", "Coffee and croissant", 6.5, 9.5),
]
tabs = []  # (friend, debt id) of food and drinks tabs still open
day = START.date() + timedelta(days=1)
while day <= NOW.date():
    wd = day.weekday()
    month = day.month
    summer = month in (6, 7, 8)

    # groceries, a few times a week
    if rng.random() < (0.45 if wd < 5 else 0.6):
        acc = CASH if rng.random() < 0.18 else PF
        if rng.random() < 0.12:
            spend(
                acc,
                C("Groceries"),
                -chf(40 * NEEDS, 95 * NEEDS),
                at(day),
                rng.choice(GROCERY_DETAILS),
                rng.choice(GROCERS),
            )
        else:
            payee = rng.choice(GROCERS) if rng.random() < 0.93 else None
            spend(
                acc,
                C("Groceries"),
                -chf(6 * NEEDS, 38 * NEEDS)
                if rng.random() < 0.7
                else -chf(40 * NEEDS, 95 * NEEDS),
                at(day),
                None if payee else "Groceries",
                payee,
            )
    # bakery on weekends
    if wd >= 5 and rng.random() < 0.3:
        spend(
            CASH,
            C("Groceries"),
            -chf(3.2 * NEEDS, 9.8 * NEEDS),
            at(day, 9),
            "Bakery" if rng.random() < 0.6 else None,
            "Bäckerei Moser" if rng.random() < 0.5 else None,
        )
    # eating out
    if rng.random() < (0.12 if wd < 4 else 0.3) * WANTS:
        payee, desc, lo, hi = rng.choice(FOOD)
        spend(
            PF if rng.random() < 0.7 else CASH,
            C("Restaurant, fast-food"),
            -chf(lo, hi),
            at(day, rng.choice([12, 12, 19, 20])),
            desc,
            payee,
        )
    if rng.random() < (0.1 if wd < 4 else 0.28) * WANTS:
        payee, desc, lo, hi = rng.choice(BARS)
        spend(
            CASH if rng.random() < 0.5 else PF,
            C("Bar, cafe"),
            -chf(lo, hi),
            at(day, rng.choice([10, 17, 21, 22])),
            desc,
            payee,
        )
    # transport
    if rng.random() < 0.07:
        trip = rng.choice(
            [
                ("Bern", 12.40, 25.60),
                ("Zurich", 23.20, 46.40),
                ("Bus day pass", 4.60, 9.20),
                ("Lausanne", 14.10, 28.20),
            ]
        )
        spend(
            PF,
            C("Public transport"),
            -rng.choice(trip[1:]),
            at(day, rng.choice([7, 8, 17])),
            trip[0]
            if rng.random() < 0.5 or trip[0] == "Bus day pass"
            else f"Train to {trip[0]}",
        )
    if rng.random() < 0.02 * WANTS:
        spend(
            PF,
            C("Taxi"),
            -chf(18, 38),
            at(day, rng.choice([1, 2, 3])),
            "Home" if rng.random() < 0.5 else None,
            "Uber",
        )
    # online shopping on Paypal
    if rng.random() < 0.045 * WANTS:
        what = rng.choice(
            [
                ("Clothes, shoes", "Zalando", "Jacket", 79, 149),
                ("Clothes, shoes", "Zalando", "Sneakers", 89, 139),
                ("Clothes, shoes", "Zalando", "T-shirts", 29, 59),
                ("Software, apps, games", "Steam", None, 9.9, 59.9),
                ("Software, apps, games", "Steam", "Game on sale", 4.9, 19.9),
                ("Electronics, accessories", "AliExpress", "USB-C cables", 6, 18),
                ("Books, audio, subscriptions", "Ex Libris", "Books", 18, 42),
                ("Home, garden", "IKEA", "Lamp and storage boxes", 25, 89),
            ]
        )
        spend(
            PP,
            C(what[0]),
            -chf(what[3], what[4]),
            at(day, rng.choice([21, 22, 23])),
            what[2],
            what[1],
        )
    # shopping in town
    if rng.random() < 0.03 * WANTS:
        what = rng.choice(
            [
                ("Clothes, shoes", "H&M", None, 25, 85),
                ("Clothes, shoes", "Decathlon", "Running shoes", 59, 119),
                ("Stationery, tools", "Manor", "Notebooks and pens", 8, 24),
                ("Home, garden", "Jumbo", "Plants and pots", 15, 48),
                ("Wellness, beauty", None, "Shampoo and skincare", 12, 38),
            ]
        )
        spend(
            PF,
            C(what[0]),
            -chf(what[3], what[4]),
            at(day, rng.choice([14, 15, 16, 17])),
            what[2],
            what[1],
        )
    # culture, hobbies
    if rng.random() < 0.025 * WANTS:
        what = rng.choice(
            [
                ("Culture, sport events", "Concert", 39, 79),
                ("Culture, sport events", "Cinema", 14, 19),
                ("Culture, sport events", "Football match", 25, 35),
                ("Hobbies", "Climbing gym", 22, 27),
                ("Hobbies", "Film rolls and development", 18, 45),
            ]
        )
        spend(
            PF if rng.random() < 0.6 else CASH,
            C(what[0]),
            -chf(what[2], what[3]),
            at(day, rng.choice([14, 19, 20])),
            what[1],
        )
    # haircut every couple of months
    if day.day == 12 and month % 2 == 0:
        spend(CASH, C("Wellness, beauty"), -35, at(day, 10), "Haircut", "Salon Figaro")
    # pharmacy
    if rng.random() < 0.012:
        spend(
            PF,
            C("Health care, doctor"),
            -chf(12, 45),
            at(day, 11),
            rng.choice([None, "Painkillers", "Cold medicine", "Plasters"]),
            "Pharmacy",
        )
    # ATM withdrawals and deposits
    cash = balance(CASH, day)
    if cash < 60 and rng.random() < 0.5:
        transfer(
            PF,
            CASH,
            rng.choice([100, 100, 150, 200]),
            at(day, rng.choice([11, 12, 17, 18])),
            rng.choice(["ATM", None]),
        )
    elif cash > 450 and wd < 5 and rng.random() < 0.15:
        transfer(
            CASH,
            PF,
            round(cash - 120, -1),
            at(day, rng.choice([11, 12, 17])),
            rng.choice(["Cash deposit", None]),
        )
    if balance(PP, day) < 40 and rng.random() < 0.25:
        transfer(PF, PP, rng.choice([50, 100, 100, 150]), at(day, 20))

    # side incomes
    if wd in (1, 3) and rng.random() < 0.38 and month not in (7, 8):
        hours = rng.choice([1, 1.5, 2])
        spend(
            CASH,
            C("Wage, invoices"),
            earn(30 * hours),
            at(day, 18, 30),
            rng.choice([f"Maths tutoring {hours:g}h", "Tutoring"]),
            rng.choice(["Lena", "Noé", "Elias"]),
            ["Side jobs"],
        )
    if summer and wd == 0 and rng.random() < 0.6:
        spend(
            PF,
            C("Wage, invoices"),
            earn(chf(220, 560, 1)),
            at(day, 9),
            "Bar shifts",
            "Eventcrew GmbH",
            ["Side jobs"],
        )
    if rng.random() < 0.012:
        spend(
            PP if rng.random() < 0.5 else PF,
            C("Wage, invoices"),
            earn(rng.choice([150, 180, 250, 300, 380])),
            at(day, 19),
            rng.choice(
                ["Wedding photos", "Portrait shoot", "Product photos", "Event photos"]
            ),
            rng.choice(["M. Rossi", "Studio Nord", "A. Meier", "Café Central"]),
            ["Side jobs"],
        )
    if rng.random() < 0.01:
        spend(
            PP,
            C("Sale"),
            chf(15, 120, 5),
            at(day, 20),
            rng.choice(
                ["Old headphones", "Jacket", "Board games", "Camera lens", "Desk chair"]
            ),
            "Ricardo",
        )

    # food and drinks with friends on credit
    if rng.random() < 0.02 * WANTS:
        friend = rng.choice(["Mia", "Sam", "Jonas", "Chloé"])
        tab = next((t for t in tabs if t[0] == friend), None)
        if not tab:
            tab = (friend, uid())
            debts.append(
                {
                    "id": tab[1],
                    "payee": friend,
                    "description": "Food and drinks",
                    "closed": False,
                    "created": iso(at(day, 21)),
                }
            )
            tabs.append(tab)
        if rng.random() < 0.55:
            # friend paid for me
            add(
                CASH,
                RECEIVED,
                chf(12, 38),
                at(day, 21),
                rng.choice(["Pizza", "Drinks", "Burger", "Round of beers", None]),
                friend,
                debtId=tab[1],
            )
        else:
            add(
                PF,
                PAID,
                -chf(12, 38),
                at(day, 21),
                rng.choice(["Dinner", "Drinks", "Kebabs", None]),
                friend,
                debtId=tab[1],
            )
    # tabs settled after Christmas, except the newest
    if (day.month, day.day) == (12, 28):
        for friend, debt_id in tabs[:-1]:
            owed = sum(float(r["value"]) for r in records if r.get("debtId") == debt_id)
            if abs(owed) >= 0.05:
                add(
                    PF,
                    PAID if owed > 0 else RECEIVED,
                    -owed,
                    at(day, 18),
                    "Settled up",
                    friend,
                    debtId=debt_id,
                )
            next(d for d in debts if d["id"] == debt_id)["closed"] = True
        tabs = tabs[-1:]
    day += timedelta(days=1)

# no account goes below zero: an ATM withdrawal or a Paypal top-up comes just before
records.sort(key=lambda r: r["datetime"])
running = {CASH: 0.0, PP: 0.0}
for r in list(records):
    if r["accountId"] in running:
        running[r["accountId"]] += float(r["value"])
        if running[r["accountId"]] < 0:
            amount = max(100, math.ceil(-running[r["accountId"]] / 50) * 50)
            dt = datetime.fromisoformat(
                r["datetime"].replace("Z", "+00:00")
            ) - timedelta(minutes=3)
            transfer(
                PF,
                r["accountId"],
                amount,
                dt,
                "ATM" if r["accountId"] == CASH else None,
            )
            running[r["accountId"]] += amount
records.sort(key=lambda r: r["datetime"])
records = [r for r in records if r["datetime"] <= iso(NOW)]
kept = {r["id"] for r in records}
record_labels = [l for l in record_labels if l["recordId"] in kept]

wallet = {
    "id": uid(),
    "idKey": base64.b64encode(WALLET_KEY).decode(),
    "name": "Test wallet",
    "currency": "CHF",
    "created": iso(START - timedelta(minutes=5)),
}
out = {
    "formatName": "one.naito.wallet",
    "formatVersion": 1,
    "exportedAt": iso(NOW),
    "data": {
        "wallet": wallet,
        "contents": {
            "accounts": accounts,
            "categories": categories,
            "labels": labels,
            "debts": debts,
            "planned": planned,
            "planned_entries": planned_entries,
            "planned_labels": planned_labels,
            "records": records,
            "record_labels": record_labels,
        },
    },
}
json.dump(out, open(args.output_file, "w"), ensure_ascii=False, indent=2)

# report balances each quarter, at the end, and the lowest each account reached
names = {a["id"]: a["name"] for a in accounts}
bal = {n: 0.0 for n in names.values()}
lowest = dict(bal)
quarter = None
for r in records:
    if r["datetime"][:7] != quarter and r["datetime"][5:7] in ("01", "04", "07", "10"):
        quarter = r["datetime"][:7]
        print(quarter, {k: round(v, 2) for k, v in bal.items()})
    bal[names[r["accountId"]]] += float(r["value"])
    lowest[names[r["accountId"]]] = min(
        lowest[names[r["accountId"]]], bal[names[r["accountId"]]]
    )
print(
    "end",
    {k: round(v, 2) for k, v in bal.items()},
    "records",
    len(records),
    "debts",
    len(debts),
)
print("lowest", {k: round(v, 2) for k, v in lowest.items()})
