# French glossary

How `frontend/i18n/locales/fr.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference. Gender and number are given so a sentence built around the term agrees with it.

When a term changes, edit `fr.ts` and this file in the same change.

## Money and records

| English                  | French                                  | Notes                                                                                                                   |
| ------------------------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | une opération, des opérations           | One income, expense, transfer or settlement entry. Never _enregistrement_, which is the act of saving.                  |
| income                   | les revenus (section), un revenu (kind) | Plural for sections, tabs and filters; singular for the kind of a single record.                                        |
| expense                  | les dépenses, une dépense               | Same split as income.                                                                                                   |
| transfer                 | un transfert, des transferts            | A transfer between two accounts of the wallet. _Virement_ stays for a SEPA bank transfer.                               |
| transfer outside         | un transfert externe                    | Outside the wallet; the account itself is _extérieur_.                                                                  |
| settle                   | solder                                  | Kind of record that settles a debt.                                                                                     |
| kind                     | un type                                 | Kind of record _type d'opération_, filter _type d'opérations_.                                                          |
| adjustment               | un ajustement                           | The built-in category of the same name.                                                                                 |
| payee                    | un créancier                            | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | un débiteur                             | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | un montant                              | Received amount, on a transfer between currencies: _le montant reçu_.                                                   |
| description              | la description                          |                                                                                                                         |
| date and time            | la date et l'heure                      | _Date et heure de début_ for the start.                                                                                 |
| balance                  | un solde                                | Opening balance _le solde initial_, balance as of _le solde au_, current balance _le solde actuel_.                     |
| currency                 | une devise                              | Main currency _la devise principale_, custom currency _la devise personnalisée_.                                        |
| exchange rate            | un taux de change                       |                                                                                                                         |
| split (a record)         | partager                                | The share of a split record is _une part_; split evenly _partager équitablement_.                                       |
| planned payment          | un paiement planifié                    |                                                                                                                         |
| plan a payment           | planifier un paiement                   | Also _planifier un remboursement_ for a debt.                                                                           |
| recurrence               | une récurrence                          | _Once or repeating_ is _une fois ou à répétition_, one-time _unique_.                                                   |
| auto validate            | la validation automatique               | Field label. The badge next to a planned payment says _Validation auto_.                                                |
| pending approval         | en attente de votre validation          |                                                                                                                         |
| validate                 | valider                                 | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | ignorer                                 | Skipped is _ignoré_, unskip _rétablir_.                                                                                 |
| all time                 | tout l'historique                       |                                                                                                                         |
| time span                | la période                              |                                                                                                                         |
| today, yesterday         | aujourd'hui, hier                       |                                                                                                                         |

## Wallet structure

| English           | French             | Notes                                                                                                                                                                 |
| ----------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| wallet            | un portefeuille    | Shared wallet _un portefeuille partagé_, leave _quitter_, delete _supprimer_.                                                                                         |
| account (money)   | un compte          | A bank account, cash, a card.                                                                                                                                         |
| category          | une catégorie      | Subcategory _une sous-catégorie_; parent _dans_; unknown _catégorie inconnue_.                                                                                        |
| label             | une étiquette      |                                                                                                                                                                       |
| budget            | un budget          | Budgeted _budgété_, spent _dépensé_, amount per period _montant par période_.                                                                                         |
| rollover          | le report          | What a budget period leaves unspent or overspends, carried into the next one. Roll over _Reporter le reste_, rolls over _Avec report_, with rollover _Report inclus_. |
| debt              | une dette          | Money lent _les prêts_, money borrowed _les emprunts_.                                                                                                                |
| settled           | soldée             | Once the balance is back to zero. Never _réglée_.                                                                                                                     |
| closed            | clôturée           | The closed tab and state take the debts settled or closed by hand.                                                                                                    |
| forgive a debt    | pardonner la dette |                                                                                                                                                                       |
| repayment         | un remboursement   |                                                                                                                                                                       |
| period            | une période        | Quarter _un trimestre_, past period _période passée_, period paid _période payée_.                                                                                    |
| semester          | le semestre        |                                                                                                                                                                       |
| duration / length | une durée          | A recurrence interval; a budget's length is also _durée_, an interval _un intervalle_.                                                                                |
| overview          | l'aperçu           | Page title of a wallet.                                                                                                                                               |
| filters, sort     | les filtres, trier | Sort options read _par nom_, _par solde_, _plus récent_.                                                                                                              |
| search            | rechercher         |                                                                                                                                                                       |

## Sharing and security

| English               | French                                      | Notes                                                                                            |
| --------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| user                  | un utilisateur                              | _Personne_ only where the English says person, such as the person scanning a greeting QR code.   |
| known user            | un utilisateur connu                        |                                                                                                  |
| entry (known user)    | une entrée                                  | The stored identity of a known user, not money.                                                  |
| nickname              | un pseudo                                   |                                                                                                  |
| greeting link         | un lien de salutation                       | Sets up and verifies the identity of the person you share with.                                  |
| invite link           | un lien d'invitation                        | Opens a signup.                                                                                  |
| secure channel        | un canal sécurisé                           |                                                                                                  |
| verify                | vérifier                                    | Verified _vérifiée_, verification version _version de vérification_.                             |
| access level          | le niveau d'accès                           | Can view _consultation_, can edit _modification_, revoke _révoquer_.                             |
| share                 | partager                                    |                                                                                                  |
| owner                 | le propriétaire                             | Of a wallet. Leaving only removes your own access, it does not delete the wallet.                |
| device                | un appareil                                 | Trusted device _un appareil de confiance_, trust this device _faire confiance à cet appareil_.   |
| key                   | une clé                                     |                                                                                                  |
| key replacement       | le remplacement des clés                    | Never _rotation_.                                                                                |
| take over             | reprendre                                   | Taking over an interrupted key replacement.                                                      |
| session               | une session                                 |                                                                                                  |
| storage               | un stockage                                 | Storage full _stockage plein_.                                                                   |
| sync                  | la synchronisation                          | Verb _synchroniser_, busy _synchronisation avec le cloud_, not syncing _pas de synchronisation_. |
| offline               | hors ligne                                  | The offline version _la version hors ligne_.                                                     |
| encryption            | le chiffrement                              | Encrypted _chiffré_, re-encrypt _rechiffrer_.                                                    |
| username, password    | le nom d'utilisateur, le mot de passe       |                                                                                                  |
| login, logout, signup | la connexion, la déconnexion, l'inscription | Failed _échec de la connexion_.                                                                  |
| backup                | une sauvegarde                              |                                                                                                  |
| data persistence      | la persistance des données                  |                                                                                                  |
| tour                  | le guide                                    |                                                                                                  |

## Account and subscription

| English          | French               | Notes                                                                                            |
| ---------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| account (login)  | un compte            | Same word as a bank account, as in English.                                                      |
| subscription     | un abonnement        |                                                                                                  |
| subscribe        | s'abonner            |                                                                                                  |
| top-up           | une recharge         | One-time _recharge unique_, automatic _recharge automatique_.                                    |
| time (paid time) | le temps             | Add time _ajouter du temps_, no time left _plus de temps_, time ran out _le temps s'est écoulé_. |
| trial            | un essai             | Free trial _l'essai gratuit_, {n} days free _{n} jours gratuits_.                                |
| store            | la boutique          | Store account _le compte de la boutique_, on Google Play or the App Store.                       |
| payment method   | le moyen de paiement |                                                                                                  |
| transaction ID   | l'ID de transaction  | Never _numéro_ or a translated _ID_; it is the reference a payment must carry.                   |
| support          | le support           |                                                                                                  |
| settings         | les paramètres       | Preferences _les préférences_.                                                                   |
| beta             | la bêta              |                                                                                                  |

## Import and export

| English   | French           | Notes                                                                             |
| --------- | ---------------- | --------------------------------------------------------------------------------- |
| import    | l'import (m.)    | Verb _importer_, importing a row _importer cette ligne_.                          |
| export    | l'export (m.)    | Verb _exporter_.                                                                  |
| file      | un fichier       | Wallet file _fichier de portefeuille_; format names such as CSV stay as they are. |
| row       | une ligne        | Rows to skip _lignes à ignorer_, rows without an account _lignes sans compte_.    |
| column    | une colonne      |                                                                                   |
| sheet     | une feuille      | A spreadsheet tab; also _un tableur_ for the spreadsheet itself.                  |
| parsing   | l'analyse        |                                                                                   |
| duplicate | un doublon       | Possible duplicate _doublon possible_.                                            |
| warning   | un avertissement |                                                                                   |
| discard   | abandonner       |                                                                                   |

## Statistics

| English       | French                | Notes                                                                            |
| ------------- | --------------------- | -------------------------------------------------------------------------------- |
| statistics    | les statistiques      |                                                                                  |
| balance       | le solde              | Balance trend _évolution du solde_.                                              |
| expenses      | les dépenses          | Expenses per category _dépenses par catégorie_.                                  |
| cash flow     | le flux de trésorerie |                                                                                  |
| projections   | les projections       | Expected _prévu_, expected income _revenus prévus_.                              |
| reports       | les rapports          | Records book _le livre des opérations_, total _total_, net _flux de trésorerie_. |
| daily average | la moyenne par jour   | Per record _par opération_.                                                      |
| group by      | regrouper par         |                                                                                  |
| comparison    | la comparaison        |                                                                                  |

## Actions and buttons

| English    | French            | Notes                                                                             |
| ---------- | ----------------- | --------------------------------------------------------------------------------- |
| create     | créer             | _Créer un portefeuille_, _Créer une opération_, verb then noun.                   |
| new        | nouveau, nouvelle | Agrees with the noun: _Nouvelle opération_, _Nouveau paiement_, _Nouvelle dette_. |
| edit       | modifier          | Also _changer_ only where the English says "change".                              |
| save       | enregistrer       | The act, never a record. _Enregistrer l'opération_ for "save record".             |
| add        | ajouter           |                                                                                   |
| delete     | supprimer         | _Supprimer le compte_ for an account, _supprimer l'opération_ for a record.       |
| remove     | retirer           | Taking something out of a set, as in _retirer la part_.                           |
| cancel     | annuler           |                                                                                   |
| confirm    | confirmer         |                                                                                   |
| close      | fermer            | A modal or panel; a closed debt is _clôturée_, with no verb form in use.          |
| open       | ouvrir            |                                                                                   |
| choose     | choisir           |                                                                                   |
| continue   | continuer         |                                                                                   |
| back, next | retour, suivant   |                                                                                   |
| done       | terminé           |                                                                                   |
| duplicate  | dupliquer         | Copying a wallet into a separate one.                                             |
| forget     | oublier           | An import history or a known user.                                                |
| revoke     | révoquer          | Access.                                                                           |

## Style rules

- Address the reader formally: **vous**, and keep the warm tone of the English rather than an administrative one.
- Prefer wording that is not gendered at all, such as an infinitive or a role noun. Where nothing neutral fits, use the point médian that the file already uses: _seul·e_, _sûr·e_, _déconnecté·e_.
- Use _utilisateur_ for another user of the app, and _personne_ only where the English says person.
- Sentence case for labels and headings, with no full stop on a label. An ellipsis is the single character _…_, as in _Génération…_.
- A space goes before _! ? : ;_ as in the rest of the file: _Profitez de naito Wallet !_, _Lecture seule : plus de temps_.
- Interpolations keep their braces and their exact spelling: _"{name}"_, _{count} opérations_, _nous n'avons pas pu choisir de catégorie pour {count} d'entre elles_.
- A plural message has two branches. `frontend/i18n/i18n.config.ts` gives French `zeroAndOneSingular`, so 0 and 1 take the first branch and any higher count the second, and the first branch has to read correctly at zero too: _Aucun compte pour l'instant_, not a positive singular.
- Size a label to the English one. French runs longer, so drop an article rather than wrap a button.
