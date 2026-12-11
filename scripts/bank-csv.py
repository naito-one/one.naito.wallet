#!/usr/bin/env python3
# write the records of one account of a one.naito.wallet export as a Swiss bank's CSV statement, to test the CSV import against a wallet that holds part of the same history
# the statement covers the bank's booking dates. The bank books a card payment on the next working day and writes its own text from the payee, with no category, label or note. The import still flags a record of the wallet as a duplicate, since it matches by amount within a few days
# usage: python3 scripts/bank-csv.py <wallet-export> <account-name> <from> <to> <output-file>

import argparse, csv, json
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

parser = argparse.ArgumentParser()
parser.add_argument("wallet_export")
parser.add_argument("account")
parser.add_argument("start", type=date.fromisoformat)
parser.add_argument("end", type=date.fromisoformat)
parser.add_argument("output_file")
args = parser.parse_args()

ZONE = ZoneInfo("Europe/Zurich")
IBAN = "CH93 0076 2011 6238 5295 7"

contents = json.load(open(args.wallet_export))["data"]["contents"]
account_names = {a["id"]: a["name"] for a in contents["accounts"]}
account = next(a["id"] for a in contents["accounts"] if a["name"] == args.account)
by_id = {r["id"]: r for r in contents["records"]}
categories = {c["id"]: c["name"] for c in contents["categories"]}
# the bank books a record and its debt shares as one amount. A share the person paid for me cancels my part, so the bank shows nothing
shares = {}
for r in contents["records"]:
    if "shareOf" in r:
        shares[r["shareOf"]] = shares.get(r["shareOf"], 0) + float(r["value"])


def working_day(d):
    while d.weekday() >= 5:
        d += timedelta(days=1)
    return d


def is_card(r):
    return float(r["value"]) < 0 and not {"transferId", "debtId", "plannedId"} & r.keys()


def booking_text(r, local):
    payee = (r.get("payee") or "").upper()
    stamp = local.strftime("%d.%m.%Y %H:%M")
    if "transferId" in r:
        other = account_names[by_id[r["transferId"]]["accountId"]]
        if other == "Cash":
            return f"Retrait Bancomat {stamp}"
        return f"{'Débit' if float(r['value']) < 0 else 'Crédit'} {other.upper()}"
    if "debtId" in r:
        return f"TWINT {'envoyé à' if float(r['value']) < 0 else 'reçu de'} {payee}"
    if is_card(r):
        return f"Achat carte de débit {stamp} {payee or categories[r['categoryId']].upper()}"
    # a standing order or a credit names its payee, or what it is for when it has none
    what = payee or (r.get("description") or categories[r["categoryId"]]).upper()
    return f"{'Ordre permanent' if float(r['value']) < 0 else 'Crédit'} {what}"


entries = []
for r in contents["records"]:
    local = datetime.fromisoformat(r["datetime"].replace("Z", "+00:00")).astimezone(ZONE)
    booked = working_day(local.date() + timedelta(days=1 if is_card(r) else 0))
    if r["accountId"] == account and "shareOf" not in r and args.start <= booked <= args.end:
        entries.append((booked, local, r))

rows = []
for booked, local, r in sorted(entries, key=lambda e: e[:2]):
    value = round(float(r["value"]) + shares.get(r["id"], 0), 2)
    if value == 0:
        continue
    rows.append(
        [
            booked.strftime("%d.%m.%Y"),
            local.strftime("%d.%m.%Y"),
            f"ZV{booked:%Y%m%d}/{700000 + len(rows) * 37}",
            "Compte privé",
            args.account,
            IBAN,
            booking_text(r, local),
            f"{value:.2f}" if value > 0 else "",
            f"{-value:.2f}" if value < 0 else "",
        ]
    )

with open(args.output_file, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, delimiter=";")
    w.writerow(["Date de compt.", "Date valeur", "Numéro de l'ordre", "Compte", "Alias de compte", "IBAN", "Texte comptable", "Crédit", "Débit"])
    w.writerows(rows)
print(len(rows), "rows")
