# German glossary

How `frontend/i18n/locales/de.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference. Articles are given so a sentence built around the term agrees with it.

When a term changes, edit `de.ts` and this file in the same change.

## Money and records

| English                  | German                                       | Notes                                                                                                                   |
| ------------------------ | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | die Buchung, die Buchungen                   | One income, expense, transfer or settlement entry.                                                                      |
| income                   | die Einnahmen (section), die Einnahme (kind) | Plural for sections, tabs and filters; singular for the kind of a single record.                                        |
| expense                  | die Ausgaben, die Ausgabe                    | Same split as income.                                                                                                   |
| transfer                 | die Umbuchung                                | A transfer between two accounts of the wallet. _Überweisung_ stays for a SEPA bank transfer.                            |
| transfer outside         | die externe Umbuchung                        | The account itself is _Extern_.                                                                                         |
| settle                   | begleichen                                   | Kind of record that settles a debt.                                                                                     |
| kind                     | die Art                                      | _Art der Buchungen_.                                                                                                    |
| adjustment               | die Korrektur                                |                                                                                                                         |
| payee                    | der:die Empfänger:in                         | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | der:die Zahler:in                            | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | der Betrag                                   | Received amount _Erhaltener Betrag_.                                                                                    |
| description              | die Beschreibung                             |                                                                                                                         |
| date and time            | Datum und Uhrzeit                            |                                                                                                                         |
| balance                  | der Kontostand                               | Opening balance _Anfangsbestand_, balance as of _Kontostand am_.                                                        |
| currency                 | die Währung                                  | Main currency _Hauptwährung_, custom currency _Eigene Währung_.                                                         |
| exchange rate            | der Wechselkurs                              |                                                                                                                         |
| split (a record)         | aufteilen                                    | Split with _Geteilt mit_, split evenly _Gleichmäßig aufteilen_, a share _der Anteil_.                                   |
| planned payment          | die geplante Zahlung                         |                                                                                                                         |
| plan a payment           | Zahlung planen                               | _Rückzahlung planen_ for a debt.                                                                                        |
| recurrence               | die Wiederholung                             | One-time _Einmalig_.                                                                                                    |
| auto validate            | automatisch bestätigen                       | The badge next to a planned payment says _Bestätigt automatisch_.                                                       |
| pending approval         | wartet auf Ihre Bestätigung                  |                                                                                                                         |
| validate                 | buchen                                       | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | überspringen                                 | Skipped _Übersprungen_, unskip _Überspringen aufheben_.                                                                 |
| all time                 | Gesamter Zeitraum                            |                                                                                                                         |
| time span                | der Zeitraum                                 |                                                                                                                         |
| today, yesterday         | heute, gestern                               |                                                                                                                         |

## Wallet structure

| English         | German            | Notes                                                                                                                                              |
| --------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| wallet          | das Wallet        | Shared wallet _Geteiltes Wallet_, leave _verlassen_.                                                                                               |
| account (money) | das Konto         | A bank account, cash, a card.                                                                                                                      |
| category        | die Kategorie     | Subcategory _Unterkategorie_, parent _Innerhalb von_, unknown _Unbekannte Kategorie_.                                                              |
| label           | das Label         |                                                                                                                                                    |
| budget          | das Budget        | Budgeted _Budgetiert_, recorded _Gebucht_, amount per period _Betrag pro Periode_.                                                                 |
| rollover        | der Übertrag      | What a budget period leaves unspent or overspends, carried into the next one. Roll over _Übertragen_, rolls over and with rollover _Mit Übertrag_. |
| debt            | die Schuld        | Lent _Verliehen_, borrowed _Geliehen_.                                                                                                             |
| settled         | beglichen         | Once the balance is back to zero.                                                                                                                  |
| closed          | abgeschlossen     | Open _Offen_, reopen _wieder öffnen_.                                                                                                              |
| forgive a debt  | Schuld erlassen   |                                                                                                                                                    |
| repayment       | die Rückzahlung   |                                                                                                                                                    |
| period          | die Periode       | Past period _Vergangene Periode_.                                                                                                                  |
| semester        | das Semester      | As used in Switzerland. Semester from _Semester ab_.                                                                                               |
| length          | die Länge         | A budget's period length.                                                                                                                          |
| overview        | die Übersicht     | Page title of a wallet.                                                                                                                            |
| filters, sort   | Filter, sortieren | Sort options read _Nach Name_, _Neueste zuerst_.                                                                                                   |
| search          | suchen            |                                                                                                                                                    |

## Sharing and security

| English               | German                           | Notes                                                                    |
| --------------------- | -------------------------------- | ------------------------------------------------------------------------ |
| user                  | die Person                       | Another user of the app. _Benutzername_ stays for the username.          |
| known user            | die bekannte Person              |                                                                          |
| nickname              | der Spitzname                    |                                                                          |
| greeting link         | der Begrüßungslink               | Sets up and verifies the identity of the person you share with.          |
| invite link           | der Einladungslink               | Opens a signup.                                                          |
| secure channel        | der sichere Kanal                |                                                                          |
| verify                | prüfen                           | Verified _geprüft_.                                                      |
| access level          | die Zugriffsstufe                | Can view _Darf ansehen_, can edit _Darf bearbeiten_, revoke _entziehen_. |
| share                 | teilen                           |                                                                          |
| owner                 | der:die Besitzer:in              | Of a wallet.                                                             |
| device                | das Gerät                        | Trust this device _Diesem Gerät vertrauen_.                              |
| key replacement       | die Schlüsselersetzung           | Never _Rotation_. Take over _übernehmen_.                                |
| session               | die Sitzung                      |                                                                          |
| storage               | der Speicher                     | Storage full _Speicher voll_.                                            |
| sync                  | die Synchronisierung             | Busy _Synchronisiert mit der Cloud_.                                     |
| offline               | offline                          | The offline version _die Offline-Version_.                               |
| encryption            | die Verschlüsselung              | _Ende-zu-Ende-Verschlüsselung_.                                          |
| username, password    | der Benutzername, das Passwort   |                                                                          |
| login, logout, signup | anmelden, abmelden, registrieren | Failed _Anmeldung fehlgeschlagen_.                                       |
| backup                | das Backup                       |                                                                          |
| data persistence      | die dauerhafte Datenspeicherung  |                                                                          |
| tour                  | die Tour                         |                                                                          |

## Account and subscription

| English          | German              | Notes                                                                |
| ---------------- | ------------------- | -------------------------------------------------------------------- |
| account (login)  | das Konto           | Same word as a bank account, as in English.                          |
| subscription     | das Abo             | Subscribe _Abonnieren_.                                              |
| top-up           | die Aufladung       | One-time _Einmalige Aufladung_, automatic _Automatisch_.             |
| time (paid time) | die Laufzeit        | Add time _Laufzeit hinzufügen_, no time left _keine Laufzeit übrig_. |
| trial            | die Testphase       | Start free trial _Gratis testen_.                                    |
| store            | der Store           | _Store-Abo-Richtlinie_.                                              |
| payment method   | die Zahlungsmethode |                                                                      |
| transaction ID   | die Transaktions-ID |                                                                      |
| support          | der Support         |                                                                      |
| settings         | die Einstellungen   |                                                                      |
| beta             | die Beta            |                                                                      |

## Import and export

| English   | German            | Notes                                    |
| --------- | ----------------- | ---------------------------------------- |
| import    | der Import        | Verb _importieren_.                      |
| export    | der Export        | Verb _exportieren_.                      |
| file      | die Datei         |                                          |
| row       | die Zeile         | Rows to skip _Zu überspringende Zeilen_. |
| column    | die Spalte        |                                          |
| sheet     | das Tabellenblatt |                                          |
| parsing   | das Einlesen      |                                          |
| duplicate | das Duplikat      | Possible duplicate _Mögliches Duplikat_. |
| warning   | die Warnung       |                                          |
| discard   | verwerfen         |                                          |

## Statistics

| English       | German                | Notes |
| ------------- | --------------------- | ----- |
| statistics    | die Statistiken       |       |
| cash flow     | der Cashflow          |       |
| projections   | die Prognose          |       |
| reports       | die Berichte          |       |
| daily average | der Tagesdurchschnitt |       |
| comparison    | der Vergleich         |       |

## Actions and buttons

| English   | German      | Notes                                                    |
| --------- | ----------- | -------------------------------------------------------- |
| create    | erstellen   | Noun then verb: _Buchung erstellen_, _Wallet erstellen_. |
| new       | neu         | Agrees with the noun: _Neue Buchung_, _Neues Wallet_.    |
| edit      | bearbeiten  |                                                          |
| save      | speichern   |                                                          |
| add       | hinzufügen  |                                                          |
| delete    | löschen     |                                                          |
| remove    | entfernen   | Taking something out of a set, as in _Anteil entfernen_. |
| cancel    | abbrechen   |                                                          |
| confirm   | bestätigen  |                                                          |
| close     | schließen   |                                                          |
| choose    | auswählen   |                                                          |
| back      | zurück      |                                                          |
| done      | fertig      |                                                          |
| duplicate | duplizieren | Copying a wallet into a separate one.                    |
| forget    | vergessen   |                                                          |
| revoke    | entziehen   |                                                          |

## Style rules

- Address the reader formally with **Sie**, and keep the warm tone of the English.
- Prefer wording that is not gendered at all, such as _Person_ or an infinitive. Where nothing neutral fits, use the Doppelpunkt: _Empfänger:in_, _Besitzer:in_.
- A button or label puts the verb last, in the infinitive: _Konto erstellen_, _Tour ausschalten_.
- Quotes are „…“.
- A plural message has two branches: the first for 1, the second for every other count, 0 included.
- Size a label to the English one. German compounds run long, so pick the shorter word where two fit.
