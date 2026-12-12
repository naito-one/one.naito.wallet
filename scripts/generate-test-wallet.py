#!/usr/bin/env python3
# generate an anonymised personal test wallet in the one.naito.wallet export format, through scripts/test_wallet.py
# the wallet runs from --start to --end. Planned payments and yearly events repeat over every year in range; one-off events keep their dates and are left out when they fall before the start
# --export-at cuts the file to what the wallet held on that day. Its history is the same as the file made without it, so scripts/bank-csv.py can write the following days from that file
# Paypal is in EUR, so a transfer to it from a CHF account converts at EUR_RATE
# --income multiplies every amount earned, salary and side jobs alike
# budgets come last: monthly ones on food, groceries, coffee and side jobs, yearly ones on clothes and presents, and one per trip. Their amounts come from what the records came to each year
# --expenses below 1 makes discretionary spending (eating out, bars, shopping, culture) less frequent and grocery baskets slightly smaller, never cheaper. Fixed bills and one-off events stay
# usage: python3 scripts/generate-test-wallet.py <reference-export> <output-file> [--start 2024-11-16] [--end 2026-11-16] [--export-at <end>] [--income 1] [--expenses 1]
# refs/lowmoney.one.naito.wallet.json used --start 2023-11-16 --income 0.85
# refs/alpha-tester/README.md holds the commands that make the alpha tester's files

import argparse, math
from datetime import date, datetime, timedelta
from test_wallet import ZONE, TestWallet, iso

parser = argparse.ArgumentParser()
parser.add_argument("reference_export")
parser.add_argument("output_file")
parser.add_argument("--start", type=date.fromisoformat, default=date(2024, 11, 16))
parser.add_argument("--end", type=date.fromisoformat, default=date(2026, 11, 16))
parser.add_argument("--export-at", type=date.fromisoformat)
parser.add_argument("--income", type=float, default=1)
parser.add_argument("--expenses", type=float, default=1)
args = parser.parse_args()
# how often discretionary spending happens, and how much of a necessity is bought
WANTS = args.expenses
NEEDS = 1 - (1 - args.expenses) * 0.25

# value of one euro in CHF
EUR_RATE = 0.93

w = TestWallet(args.reference_export, args.start, args.end, args.export_at, 20261116)
rng, START, NOW, YEARS, records, debts = w.rng, w.start, w.now, w.years, w.records, w.debts
uid, add, spend, transfer, balance, at, plan, debt = w.uid, w.add, w.spend, w.transfer, w.balance, w.at, w.plan, w.debt
first_after_start, C = w.first_after_start, w.category
TRANSFER, ADJUST, PAID, RECEIVED = (w.by_key[k] for k in ("transfers", "adjustments", "debts_paid", "debts_received"))


def chf(lo, hi, step=0.05):
    return round(round(rng.uniform(lo, hi) / step) * step, 2)


def earn(v):
    return round(round(v * args.income / 0.05) * 0.05, 2)


CASH = w.add_account("Cash", START)
PF = w.add_account("PostFinance", START + timedelta(minutes=1))
PP = w.add_account("Paypal", START + timedelta(minutes=2), "EUR", EUR_RATE)
for n in ["Side jobs", "Holidays", "Gaming PC", "Festival", "Moving"]:
    w.add_label(n, START + timedelta(minutes=3))


# --- planned payments -------------------------------------------------------
# a payee is set only where the user could have picked another one. Taxes, Serafe or the half-fare travelcard can only go to one place


def yearly_plans(description, category, latest, rise, month, day, months_left, payee=None):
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
        plan(
            description if y == NOW.year else f"{description} {y}",
            PF,
            C(category),
            value,
            start,
            rule,
            payee,
        )


salary = lambda d: earn(2432.10 / 1.02 ** (NOW.year - d.year))
plan(
    "Room rent",
    PF,
    C("Rent"),
    -820,
    first_after_start(1),
    "FREQ=MONTHLY",
    "Immo Lindenweg AG",
)
yearly_plans(
    "Basic health insurance",
    "Insurances",
    361.75,
    1.069,
    1,
    1,
    12,
    "Helvetia Care",
)
# the flatmate owes me half of the fibre and pays it back a few days after each bill
FIBRE_START = first_after_start(28)
NOAH = w.new_debt("Noah", "Half of the home fibre", at(FIBRE_START, 12, 0))
plan(
    "Home fibre",
    PF,
    C("Internet"),
    -49.90,
    FIBRE_START,
    "FREQ=MONTHLY",
    "Swisscom",
    auto=True,
    shares=[(NOAH, -49.90)],
)
for bill in w.occurrences(at(FIBRE_START, 12, 0), "FREQ=MONTHLY"):
    payback = at(bill.date() + timedelta(days=rng.randint(1, 6)), 20)
    if payback <= NOW:
        add(PF, RECEIVED, 49.90, payback, "Fibre", "Noah", debtId=NOAH)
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
    "Account package",
    PF,
    C("Charges, Fees"),
    -5,
    first_after_start(28),
    "FREQ=MONTHLY",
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
    "Gym membership",
    PF,
    C("Active sport, fitness"),
    -69,
    first_after_start(5),
    "FREQ=MONTHLY",
    "Fitpoint",
    skip={f"{y}-08" for y in YEARS} | {f"{y}-07" for y in YEARS if y % 2},
)
yearly_plans("Tax installment", "Taxes", 130, 1.13, 2, 10, 10)
plan(
    "Radio and TV fee",
    PF,
    C("TV, streaming"),
    -335,
    first_after_start(14, 2),
    "FREQ=YEARLY",
)
plan(
    "Household contents and liability",
    PF,
    C("Property insurance"),
    -184.60,
    first_after_start(1, 3),
    "FREQ=YEARLY",
    "La Mobilière",
)
plan(
    "Half-fare travelcard",
    PF,
    C("Public transport"),
    -190,
    first_after_start(8, 4),
    "FREQ=YEARLY",
)
plan(
    "Salary 60%",
    PF,
    C("Wage, invoices"),
    salary(NOW),
    first_after_start(25),
    "FREQ=MONTHLY",
    "Bergmann Books AG",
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
    "Check-up and filling",
    PF,
    C("Health care, doctor"),
    -286.50,
    NOW.date() + timedelta(days=16),
    None,
    "Dr. Keller dental practice",
)

# --- opening balances -------------------------------------------------------
add(CASH, ADJUST, 85.40, START, "Opening balance")
add(PF, ADJUST, 3412.65, START + timedelta(minutes=1), "Opening balance")
add(PP, ADJUST, 23.10, START + timedelta(minutes=2), "Opening balance")


# --- lending to help out ----------------------------------------------------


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
        (PF, at(date(2025, 7, 25), 12, 3), round(184.60 * EUR_RATE, 2), None),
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
# summer 2026 road trip in Italy. I booked the car and the flat for Sam and me, and Sam paid me back later
ROAD_TRIP = w.new_debt("Sam", "Road trip in Italy", at(date(2026, 8, 8), 19, 10))
for cat, acc, v, d, desc in [
    ("Rentals", PF, -96, 8, "Car rental"),
    ("Fuel, electricity", PF, -48.70, 8, None),
    ("Holiday, trips, hotels", PP, -268, 9, "Airbnb in Liguria"),
    ("Restaurant, fast-food", PF, -34.50, 9, "Trattoria"),
    ("Groceries", PF, -41.20, 10, None),
    ("Restaurant, fast-food", PF, -27.80, 11, "Pizza by the sea"),
    ("Parking", CASH, -12, 11, "Portofino"),
    ("Fuel, electricity", PF, -52.30, 12, None),
    ("Restaurant, fast-food", PF, -45, 12, "Last dinner"),
]:
    if desc in ("Car rental", "Airbnb in Liguria"):
        add(acc, C(cat), v, datetime(2026, 8, d, 19, 10, tzinfo=ZONE), desc, None, ["Holidays"], [(ROAD_TRIP, v)])
    else:
        E(acc, cat, v, 2026, 8, d, 19, 10, desc, None, ["Holidays"])
add(PF, RECEIVED, round(96 + 268 * EUR_RATE, 2), at(date(2026, 8, 19), 21, 5), "Car and flat", "Sam", debtId=ROAD_TRIP)
next(d for d in debts if d["id"] == ROAD_TRIP)["closed"] = True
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

    # food and drinks with friends on credit: either the friend paid my half, or I paid theirs
    if rng.random() < 0.02 * WANTS:
        friend = rng.choice(["Mia", "Sam", "Jonas", "Chloé"])
        tab = next((t for t in tabs if t[0] == friend), None)
        if not tab:
            tab = (friend, w.new_debt(friend, "Food and drinks", at(day, 21)))
            tabs.append(tab)
        half = chf(12, 38)
        if rng.random() < 0.55:
            desc, cat = rng.choice([("Pizza", "Restaurant, fast-food"), ("Drinks", "Bar, cafe"), ("Burger", "Restaurant, fast-food"), ("Round of beers", "Bar, cafe"), (None, "Bar, cafe")])
            add(CASH, C(cat), -half, at(day, 21), desc, None, shares=[(tab[1], half)])
        else:
            desc, cat = rng.choice([("Dinner", "Restaurant, fast-food"), ("Drinks", "Bar, cafe"), ("Kebabs", "Restaurant, fast-food"), (None, "Restaurant, fast-food")])
            add(PF, C(cat), -half, at(day, 21), desc, None, shares=[(tab[1], -half)])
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

# a trip still to come gets a label of its own. The flights are already paid
booked = NOW.date() - timedelta(days=27)
trip = NOW.date() + timedelta(days=130)
w.add_label("Japan", at(booked, 20, 30))
add(PF, C("Long distance"), -1180, at(booked, 20, 45), "Flights to Tokyo", "Swiss", ["Japan"])

# no account goes below zero: an ATM withdrawal or a Paypal top-up comes just before, and money from savings outside the wallet when PostFinance runs out
records.sort(key=lambda r: r["datetime"])
running = {CASH: 0.0, PP: 0.0, PF: 0.0}
for r in list(records):
    acc = r["accountId"]
    running[acc] += float(r["value"])
    dt = datetime.fromisoformat(r["datetime"].replace("Z", "+00:00")) - timedelta(minutes=3)
    if acc != PF and running[acc] < 0:
        amount = max(100, math.ceil(-running[acc] / 50) * 50)
        running[acc] += transfer(PF, acc, amount, dt, "ATM" if acc == CASH else None)
        running[PF] -= amount
    if running[PF] < 0:
        # a few hundred more than missing, so the next bills don't need another one
        amount = math.ceil((-running[PF] + 300) / 100) * 100
        add(PF, TRANSFER, amount, dt - timedelta(minutes=2), "From savings")
        running[PF] += amount

# --- budgets ----------------------------------------------------------------
# added after everything else, so they draw no random number the history above depends on
# the coffees move to a category of their own, for a budget that prefills the price of a coffee
COFFEE = w.add_category("Coffee", "Food, drinks", "material-symbols:coffee-outline-rounded")
for r in records:
    if r.get("description") in ("Coffee", "Coffee and croissant") or r.get("payee") == "Starbucks":
        r["categoryId"] = COFFEE
FIRST_MONTH = (START.date().replace(day=1) + timedelta(days=32)).replace(day=1)
FIRST_YEAR = date(START.year + 1, 1, 1)



for name, category, labels, step, income in [
    (None, C("Food, drinks"), (), 50, False),
    (None, C("Groceries"), (), 10, False),
    (None, COFFEE, (), 5, False),
    (None, None, ["Side jobs"], 50, True),
]:
    w.add_budget(
        name, FIRST_MONTH, "FREQ=MONTHLY",
        w.yearly_amounts(FIRST_MONTH, 1, step, category=category, labels=labels, income=income),
        category=category, labels=labels, income=income, record_value=4.5 if category == COFFEE else None,
    )
w.add_budget(None, FIRST_YEAR, "FREQ=YEARLY", w.yearly_amounts(FIRST_YEAR, 12, 50, category=C("Clothes, shoes")), category=C("Clothes, shoes"))
w.add_budget("Presents", FIRST_YEAR, "FREQ=YEARLY", [(FIRST_YEAR, 250)], category=C("Charity, gifts"), record_value=40)
# one budget per trip, over the trip's dates
for name, start, end, value in [
    ("Lisbon", date(2025, 7, 1), date(2025, 7, 21), 650),
    ("Road trip in Italy", date(2026, 8, 1), date(2026, 8, 20), 900),
]:
    if START.date() <= start and end <= NOW.date():
        w.add_budget(name, start, None, [(start, value)], end, labels=["Holidays"], created=at(start - timedelta(days=40), 21))
# the trip still to come, with its hotel planned
plan("Ryokan in Kyoto", PF, C("Holiday, trips, hotels"), -640, NOW.date() + timedelta(days=45), None, labels=["Japan"])
w.add_budget(f"Japan {trip.year}", trip, None, [(trip, 3200)], trip + timedelta(days=22), labels=["Japan"], created=at(booked, 20, 40))
w.write(args.output_file, "Test wallet")
