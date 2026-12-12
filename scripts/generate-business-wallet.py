#!/usr/bin/env python3
# generate a test wallet for a small studio shared by two partners, selling a video game, an art book and merch, through scripts/test_wallet.py
# small sales come in every week through the webshop and at conventions. Large income is rare and irregular: a crowdfunding campaign, a grant, the game's launch and its seasonal sales, commissions and competition prizes
# the partners pay themselves a salary each quarter when the bank account allows it, and put money in before a large expense it can't cover
# budgets come last: the crowdfunding goal, monthly merch sales and software, yearly conventions, and the console port
# usage: python3 scripts/generate-business-wallet.py <reference-export> <output-file> [--start 2024-03-01] [--end 2026-11-30]

import argparse
from datetime import date, timedelta
from test_wallet import TestWallet, name_color

parser = argparse.ArgumentParser()
parser.add_argument("reference_export")
parser.add_argument("output_file")
parser.add_argument("--start", type=date.fromisoformat, default=date(2024, 3, 1))
parser.add_argument("--end", type=date.fromisoformat, default=date(2026, 11, 30))
args = parser.parse_args()

w = TestWallet(args.reference_export, args.start, args.end, None, 20240301)
rng, START, NOW = w.rng, w.start, w.now
add, at, C = w.add, w.at, w.category
PARTNERS = ["Robin", "Sasha"]
GAME = "Tidewalker"
GAME_LAUNCH = date(2025, 4, 10)
BOOK_RELEASE = date(2025, 3, 1)


def chf(lo, hi, step=0.05):
    return round(round(rng.uniform(lo, hi) / step) * step, 2)


BANK = w.add_account("Business account", START)
SHOP = w.add_account("Webshop", START + timedelta(minutes=1))
# the colour derived from its name is the webshop's, give or take
CASH = w.add_account("Cash box", START + timedelta(minutes=2), color="#3f9a50")
for n in ["Art book", GAME, "Merch", "Conventions"]:
    w.add_label(n, START + timedelta(minutes=3))

PRIZES = w.add_category("Prizes", "Income", "material-symbols:verified-outline-rounded")
CONTRIBUTION = w.add_category("Partner contributions", "Income", "material-symbols:partner-exchange-outline-rounded")
w.add_category("Studio", None, "material-symbols:work-outline", name_color("Freelancers"))
SALARY = w.add_category("Partner salaries", "Studio", "material-symbols:payments-outline-rounded")
PRODUCTION = w.add_category("Production, printing", "Studio", "material-symbols:package-2-outline")
FREELANCERS = w.add_category("Freelancers", "Studio", "material-symbols:sign-language-outline-rounded")
BOOTHS = w.add_category("Convention booths", "Studio", "material-symbols:other-admission-outline-rounded")
SALE, INVOICES, GRANTS = C("Sale"), C("Wage, invoices"), C("Dues, grants")
ADJUST = w.by_key["adjustments"]

# --- planned payments -------------------------------------------------------
plan = w.plan
plan("Webshop plan", BANK, C("Software, apps, games"), -39, w.first_after_start(5), "FREQ=MONTHLY", "Shopkeep", auto=True)
plan("Creative suite", BANK, C("Software, apps, games"), -64.90, w.first_after_start(12), "FREQ=MONTHLY", "Adobe", auto=True)
plan("Website hosting", BANK, C("Internet"), -14, w.first_after_start(1), "FREQ=MONTHLY", "Infomaniak", auto=True)
plan("Business account package", BANK, C("Charges, Fees"), -10, w.first_after_start(28), "FREQ=MONTHLY", auto=True)
plan("Studio domain and mail", BANK, C("Internet"), -42, w.first_after_start(15, 3), "FREQ=YEARLY", "Infomaniak")
plan("Liability insurance", BANK, C("Insurances"), -385, date(2025, 1, 20), "FREQ=YEARLY", "Helvetia")
plan("Annual accounts", BANK, C("Advisory"), -950, date(2025, 4, 30), "FREQ=YEARLY", "Treuhand Meier")
plan("Business taxes", BANK, C("Taxes"), -1200, date(2025, 9, 30), "FREQ=YEARLY", amounts=lambda d: -chf(600, 1800, 50))
plan("Booth Lausanne comic con 2027", BANK, BOOTHS, -480, date(2027, 1, 15), None, "Lausanne comic con", labels=["Conventions"])

# --- what happens on given days ---------------------------------------------
events = {}


def on(day, fn):
    events.setdefault(day, []).append(fn)


def ensure(day, amount):
    """Make sure the bank account holds `amount` plus 1000 on `day`. The partners put in what is missing, in steps of 500 each"""
    lacking = amount + 1000 - w.balance(BANK, day)
    if lacking > 0:
        each = -(-lacking // 1000) * 500
        for p in PARTNERS:
            add(BANK, CONTRIBUTION, each, at(day - timedelta(days=2), 19), "to finance the next project", p)


def pay(day, category, value, description=None, payee=None, labels=(), account=BANK):
    """Pay a large expense, which the partners finance if the bank account can't"""
    if account == BANK:
        ensure(day, value)
    w.spend(account, category, -value, at(day), description, payee, labels)


def earn(day, category, value, description=None, payee=None, labels=()):
    add(BANK, category, value, at(day), description, payee, labels)


# opening contributions
for i, p in enumerate(PARTNERS):
    add(BANK, CONTRIBUTION, 2500, START + timedelta(minutes=10 + i), "starting capital", p)

# the art book: crowdfunding in autumn 2024, printed in winter, shipped to backers in February
on(date(2024, 10, 18), lambda d: earn(d, SALE, 16840.35, "Crowdfunding payout, after fees", "Kickstarter", ["Art book"]))
on(date(2024, 9, 2), lambda d: pay(d, FREELANCERS, 450, "Campaign video editing", "Noa Film", ["Art book"]))
on(date(2024, 11, 20), lambda d: pay(d, PRODUCTION, 2350, "Print deposit, 30%", "Druckerei Gasser", ["Art book"]))
on(date(2025, 1, 24), lambda d: pay(d, PRODUCTION, 5480, "Print run, 1200 copies", "Druckerei Gasser", ["Art book"]))
on(date(2025, 2, 3), lambda d: pay(d, PRODUCTION, 465.80, "Mailers and packing material", "Packhelp", ["Art book"]))
for i, (day, amount) in enumerate([(date(2025, 2, 6), 1240.50), (date(2025, 2, 10), 1385.20), (date(2025, 2, 14), 712.90)]):
    on(day, lambda d, a=amount, i=i: pay(d, C("Postal services"), a, f"Backer shipping, batch {i + 1}", "La Poste", ["Art book"]))

# the game: a grant, freelancers, the launch, then payouts that fade and come back with each seasonal sale
on(date(2024, 6, 14), lambda d: earn(d, GRANTS, 8000, f"Development grant for {GAME}, first tranche", "Cultural fund", [GAME]))
on(date(2025, 6, 20), lambda d: earn(d, GRANTS, 4000, f"Development grant for {GAME}, final tranche", "Cultural fund", [GAME]))
on(date(2024, 11, 5), lambda d: pay(d, C("Software, apps, games"), 92.35, "Store page fee", "Steam", [GAME]))
on(date(2025, 1, 15), lambda d: pay(d, FREELANCERS, 2600, "Soundtrack", "Elio Brandt", [GAME]))
on(date(2025, 3, 12), lambda d: pay(d, FREELANCERS, 820, "German and French translation", "Lingua Nord", [GAME]))
on(date(2025, 3, 28), lambda d: pay(d, C("Electronics, accessories"), 1149, "Test devices", "Digitec", [GAME]))
on(date(2025, 4, 2), lambda d: pay(d, FREELANCERS, 1500, "Launch trailer", "Noa Film", [GAME]))
on(date(2026, 2, 9), lambda d: pay(d, FREELANCERS, 1200, "Port to consoles, first milestone", "Brightforge", [GAME]))


def game_sales(month):
    """Steam sales of `month`, a date on its first day"""
    if month < GAME_LAUNCH.replace(day=1):
        return 0
    age = (month.year - GAME_LAUNCH.year) * 12 + month.month - GAME_LAUNCH.month
    base = 380 + 7400 / (1 + age) ** 1.6
    seasonal = {6: 2.6, 7: 1.4, 11: 1.6, 12: 2.4}.get(month.month, 1)
    return round(base * seasonal * rng.uniform(0.8, 1.2), 2)


# prizes and commissions, irregular
on(date(2024, 8, 26), lambda d: earn(d, PRIZES, 500, "Game jam, second place", "Swiss Game Jam", [GAME]))
on(date(2025, 5, 16), lambda d: earn(d, PRIZES, 2000, f"Best indie game, for {GAME}", "Ludicious awards", [GAME]))
on(date(2026, 3, 20), lambda d: earn(d, PRIZES, 1000, "Illustration competition, jury prize", "Bilderbuch Festival"))
on(date(2026, 9, 4), lambda d: earn(d, PRIZES, 300, "Poster competition, audience prize", "Fumetto"))
CLIENTS = ["Verlag Seeland", "Brasserie du Lac", "Kinderbuch AG", "Tourisme Jura", "Festival Ouest", "Studio Nebel"]
day = START.date() + timedelta(days=30)
while day < NOW.date():
    on(day, lambda d: earn(d, INVOICES, chf(400, 2600, 50), rng.choice(["Illustrations", "Poster", "Book cover", "Event visuals"]), rng.choice(CLIENTS)))
    day += timedelta(days=rng.randint(35, 110))

# merch production
for day, value, what in [
    (date(2024, 4, 8), 240, "Stickers, 1000"),
    (date(2024, 5, 22), 1180, "T-shirts, 80"),
    (date(2024, 10, 2), 620, "Enamel pins, 300"),
    (date(2025, 1, 10), 260, "Stickers, 1000"),
    (date(2025, 6, 3), 380, "Art prints, 200"),
    (date(2025, 9, 15), 1320, "T-shirts and tote bags"),
    (date(2025, 11, 7), 275, "Stickers, 1000"),
    (date(2026, 4, 22), 410, "Art prints, 200"),
    (date(2026, 7, 1), 290, "Stickers, 1000"),
    (date(2026, 10, 12), 1450, "Hoodies, 50"),
]:
    on(day, lambda d, v=value, x=what: pay(d, PRODUCTION, v, x, "Merchworks", ["Merch"]))

# conventions: the booth is paid ahead, the partners travel there, sell for a few days and bring the cash back
CONVENTIONS = [
    ("Lausanne comic con", date(2024, 4, 19), 3),
    ("Zurich game fair", date(2024, 9, 13), 2),
    ("Geneva art market", date(2024, 12, 7), 2),
    ("Lausanne comic con", date(2025, 4, 18), 3),
    ("Zurich game fair", date(2025, 9, 12), 3),
    ("Geneva art market", date(2025, 12, 6), 2),
    ("Lausanne comic con", date(2026, 4, 17), 3),
    ("Zurich game fair", date(2026, 9, 11), 3),
]


def convention(name, first, days):
    labels = ["Conventions"]
    on(first - timedelta(days=60), lambda d: pay(d, BOOTHS, chf(250, 600, 10), f"Booth {first.year}", name, labels))
    on(first - timedelta(days=1), lambda d: w.transfer(BANK, CASH, 200, at(d, 17), "change for the cash box"))
    on(first - timedelta(days=1), lambda d: pay(d, C("Business trips"), chf(60, 160), "Train tickets", "SBB", labels))
    if days > 2:
        on(first, lambda d: pay(d, C("Business trips"), chf(220, 420, 10), f"Hotel, {days - 1} nights", None, labels))
    for i in range(days):
        def sell(d, i=i):
            for _ in range(rng.randint(3, 6)):
                what = rng.choice(["Stickers and pins", "Prints", "T-shirts", "Art book" if d >= BOOK_RELEASE else "Prints", "Mixed"])
                add(CASH, SALE, chf(25, 260), at(d, rng.randint(10, 18)), what, None, labels)
        on(first + timedelta(days=i), sell)
    on(first + timedelta(days=days + 2), lambda d: w.transfer(CASH, BANK, round(w.balance(CASH, d) - 50, 2), at(d, 12), "cash deposit"))


for c in CONVENTIONS:
    convention(*c)

# a partner pays for the studio out of their own pocket, so the studio owes them until it pays them back
VAN = w.new_debt("Sasha", "Paid the van rental for the Zurich game fair", at(date(2025, 9, 11), 9, 30), closed=True)
on(date(2025, 9, 11), lambda d: add(BANK, C("Vehicle"), -186.40, at(d, 9, 30), "Van rental, on Sasha's card", "Mobility", ["Conventions"], [(VAN, 186.40)]))
on(date(2025, 9, 25), lambda d: add(BANK, w.by_key["debts_paid"], -186.40, at(d, 18, 4), "Paid back", "Sasha", debtId=VAN))

# --- webshop ----------------------------------------------------------------
PRODUCTS = [("Sticker sheet", 6, 5), ("Art print A4", 22, 3), ("Enamel pin", 12, 3), ("T-shirt", 32, 2), ("Tote bag", 24, 1)]
order = 1001
day = START.date()
while day <= NOW.date():
    for fn in events.get(day, []):
        fn(day)
    catalogue = PRODUCTS + ([("Art book", 45, 4)] if day >= BOOK_RELEASE else [])
    busy = 1.6 if day.month in (11, 12) else 1
    for _ in range(sum(rng.random() < 0.13 * busy for _ in range(4))):
        items = rng.choices(catalogue, weights=[p[2] for p in catalogue], k=rng.choice([1, 1, 1, 2, 2, 3]))
        total = sum(p[1] for p in items) + 7
        names = ", ".join(sorted({p[0] for p in items}))
        labels = ["Art book"] if any(p[0] == "Art book" for p in items) else ["Merch"]
        add(SHOP, SALE, total, at(day, rng.randint(7, 23)), f"Order #{order}, {names}", None, labels)
        order += 1
    # the webshop pays out on Mondays, keeping its fees
    if day.weekday() == 0:
        held = round(w.balance(SHOP, day, at(day, 6, 0)), 2)
        if held > 0:
            fee = round(held * 0.029 + 0.3, 2)
            add(SHOP, C("Charges, Fees"), -fee, at(day, 6, 5), "Payment fees", "Shopkeep")
            w.transfer(SHOP, BANK, round(held - fee, 2), at(day, 6, 10), "Webshop payout")
    # postage for the week's orders
    if day.weekday() == 3 and day > START.date() + timedelta(days=7):
        add(BANK, C("Postal services"), -chf(25, 70), at(day, 16), "Webshop parcels", "La Poste")
    # game payouts come on the 25th, for the month before last
    if day.day == 25:
        m = (day.replace(day=1) - timedelta(days=40)).replace(day=1)
        sales = game_sales(m)
        if sales:
            add(BANK, SALE, sales, at(day, 9), f"Payout for {m:%B %Y}", "Steam", [GAME])
    # the partners pay themselves at the end of each quarter, when the bank account allows it
    if day.month in (3, 6, 9, 12) and day.day == 28:
        spare = w.balance(BANK, day) - 5000
        if spare > 1000:
            each = min(4000, (spare / 2) // 250 * 250)
            for p in PARTNERS:
                add(BANK, SALARY, -each, at(day, 18), f"Salary Q{(day.month - 1) // 3 + 1}", p)
    day += timedelta(days=1)

# --- budgets ----------------------------------------------------------------
# added after everything else, so they draw no random number the history above depends on



# the crowdfunding goal. The campaign raised more
w.add_budget("Art book campaign", date(2024, 9, 15), None, [(date(2024, 9, 15), 15000)], date(2024, 11, 1), category=SALE, labels=["Art book"], income=True, created=at(date(2024, 8, 28), 21))
MONTHLY, YEARLY = date(2024, 4, 1), date(2025, 1, 1)
w.add_budget("Merch sales", MONTHLY, "FREQ=MONTHLY", w.yearly_amounts(MONTHLY, 1, 50, labels=["Merch"], income=True), labels=["Merch"], income=True)
w.add_budget(None, MONTHLY, "FREQ=MONTHLY", [(MONTHLY, 110)], category=C("Software, apps, games"))
w.add_budget(None, YEARLY, "FREQ=YEARLY", w.yearly_amounts(YEARLY, 12, 100, labels=["Conventions"]), labels=["Conventions"])
# the console port gets a label of its own. The first milestone is paid, and the second one is planned
PORT = date(2026, 2, 1)
w.add_label("Console port", at(PORT, 10))
for r in w.records:
    if r.get("description") == "Port to consoles, first milestone":
        w.record_labels.append({"id": w.uid(), "recordId": r["id"], "labelId": w.label("Console port")})
plan("Port to consoles, second milestone", BANK, FREELANCERS, -1800, date(2027, 1, 20), None, "Brightforge", labels=["Console port", GAME])
w.add_budget("Console port", PORT, None, [(PORT, 4500)], date(2027, 7, 1), labels=["Console port"], created=at(PORT, 10, 5))

w.write(args.output_file, "Studio Lanterna")
