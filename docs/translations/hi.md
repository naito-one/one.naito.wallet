# Hindi glossary

How `frontend/i18n/locales/hi.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference.

When a term changes, edit `hi.ts` and this file in the same change.

## Money and records

| English                  | Hindi                   | Notes                                                                                                                   |
| ------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | रिकॉर्ड                 | One income, expense, transfer or settlement entry.                                                                      |
| income                   | आय                      |                                                                                                                         |
| expense                  | खर्च                    |                                                                                                                         |
| transfer                 | ट्रांसफ़र               | A transfer between two accounts of the wallet.                                                                          |
| transfer outside         | बाहर ट्रांसफ़र          | The account itself is _बाहर_.                                                                                           |
| settle                   | चुकता करें              | Kind of record that settles a debt.                                                                                     |
| kind                     | प्रकार                  | _रिकॉर्ड का प्रकार_.                                                                                                    |
| adjustment               | समायोजन                 |                                                                                                                         |
| payee                    | प्राप्तकर्ता            | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | भुगतानकर्ता             | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | राशि                    | Received amount _प्राप्त राशि_.                                                                                         |
| description              | विवरण                   |                                                                                                                         |
| date and time            | तारीख़ और समय           |                                                                                                                         |
| balance                  | शेष राशि                | Opening balance _प्रारंभिक शेष राशि_, current balance _मौजूदा शेष राशि_.                                                |
| currency                 | मुद्रा                  | Main currency _मुख्य मुद्रा_, custom currency _कस्टम मुद्रा_.                                                           |
| exchange rate            | विनिमय दर               |                                                                                                                         |
| split (a record)         | बाँटना                  | Split with _किसके साथ बाँटें_, split evenly _बराबर बाँटें_, a share _हिस्सा_.                                           |
| planned payment          | नियोजित भुगतान          |                                                                                                                         |
| plan a payment           | भुगतान की योजना बनाएँ   | _चुकौती की योजना बनाएँ_ for a debt.                                                                                     |
| recurrence               | आवृत्ति                 | One-time _एक बार_.                                                                                                      |
| auto validate            | स्वतः सत्यापित करें     | The badge next to a planned payment says _स्वतः सत्यापित_.                                                              |
| pending approval         | आपकी मंज़ूरी का इंतज़ार |                                                                                                                         |
| validate                 | रिकॉर्ड करें            | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | छोड़ें                  | Skipped _छोड़ा गया_, unskip _यह भुगतान वापस लाएँ_.                                                                      |
| all time                 | पूरा समय                |                                                                                                                         |
| time span                | समय अवधि                |                                                                                                                         |
| today, yesterday         | आज, कल                  |                                                                                                                         |

## Wallet structure

| English         | Hindi                  | Notes                                                                                                                                                                |
| --------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| wallet          | वॉलेट                  | Shared wallet _साझा वॉलेट_, leave _छोड़ें_.                                                                                                                          |
| account (money) | खाता                   | A bank account, cash, a card.                                                                                                                                        |
| category        | श्रेणी                 | Subcategory _उप-श्रेणी_, parent _इसके अंदर_, unknown _अज्ञात श्रेणी_.                                                                                                |
| label           | लेबल                   |                                                                                                                                                                      |
| budget          | बजट                    | Budgeted _बजट में तय_, recorded _दर्ज_, amount per period _हर अवधि की राशि_.                                                                                         |
| rollover        | आगे बढ़ाना             | What a budget period leaves unspent or overspends, carried into the next one. Roll over _आगे बढ़ाएँ_, rolls over _आगे बढ़ता है_, with rollover _आगे बढ़ी राशि सहित_. |
| debt            | उधार                   | Lent _दिया_, borrowed _लिया_.                                                                                                                                        |
| settled         | चुकता                  | Once the balance is back to zero.                                                                                                                                    |
| closed          | बंद                    | Open _खुले_, reopen _दोबारा खोलें_.                                                                                                                                  |
| forgive a debt  | उधार माफ़ करें         |                                                                                                                                                                      |
| repayment       | चुकौती                 |                                                                                                                                                                      |
| period          | अवधि                   | Past period _पिछली अवधि_.                                                                                                                                            |
| semester        | छमाही                  |                                                                                                                                                                      |
| length          | अवधि की लंबाई          | A budget's period length.                                                                                                                                            |
| overview        | अवलोकन                 | Page title of a wallet.                                                                                                                                              |
| filters, sort   | फ़िल्टर, क्रमबद्ध करें | Sort options read _नाम से_, _सबसे हाल के_.                                                                                                                           |
| search          | खोजें                  |                                                                                                                                                                      |

## Sharing and security

| English               | Hindi                    | Notes                                                                           |
| --------------------- | ------------------------ | ------------------------------------------------------------------------------- |
| user                  | यूज़र                    |                                                                                 |
| known user            | ज्ञात यूज़र              |                                                                                 |
| nickname              | उपनाम                    |                                                                                 |
| greeting link         | ग्रीटिंग लिंक            | Sets up and verifies the identity of the person you share with.                 |
| invite link           | इनवाइट लिंक              | Opens a signup.                                                                 |
| secure channel        | सुरक्षित माध्यम          |                                                                                 |
| verify                | सत्यापित करें            | Checking known users is _जाँचना_.                                               |
| access level          | पहुँच स्तर               | Can view _देख सकते हैं_, can edit _संपादित कर सकते हैं_, revoke _अधिकार हटाएँ_. |
| share                 | साझा करें                |                                                                                 |
| owner                 | मालिक                    | Of a wallet.                                                                    |
| device                | डिवाइस                   | Trust this device _इस डिवाइस पर भरोसा करें_.                                    |
| key replacement       | कुंजी बदलना              | Never _रोटेशन_. Take over _अपने हाथ में लें_.                                   |
| session               | सेशन                     |                                                                                 |
| storage               | स्टोरेज                  | Storage full _स्टोरेज भरा है_.                                                  |
| sync                  | सिंक                     | Busy _क्लाउड के साथ सिंक हो रहा है_.                                            |
| offline               | ऑफ़लाइन                  | The offline version _ऑफ़लाइन वर्शन_.                                            |
| encryption            | एन्क्रिप्शन              | _एंड-टू-एंड एन्क्रिप्शन_.                                                       |
| username, password    | यूज़रनेम, पासवर्ड        |                                                                                 |
| login, logout, signup | लॉग इन, लॉग आउट, साइन अप | Failed _लॉग इन नहीं हो सका_.                                                    |
| backup                | बैकअप                    |                                                                                 |
| data persistence      | डेटा को बनाए रखना        |                                                                                 |
| tour                  | टूर                      |                                                                                 |

## Account and subscription

| English          | Hindi        | Notes                                                |
| ---------------- | ------------ | ---------------------------------------------------- |
| account (login)  | खाता         | Same word as a bank account, as in English.          |
| subscription     | सब्सक्रिप्शन | Subscribe _सब्सक्राइब करें_.                         |
| top-up           | टॉप-अप       | One-time _एक बार का टॉप-अप_, automatic _स्वचालित_.   |
| time (paid time) | समय          | Add time _समय जोड़ें_, no time left _समय बाकी नहीं_. |
| trial            | आज़माइश      | Start free trial _मुफ़्त आज़माइश शुरू करें_.         |
| store            | स्टोर        | On Google Play or the App Store.                     |
| payment method   | भुगतान विधि  |                                                      |
| transaction ID   | लेन-देन ID   |                                                      |
| support          | सपोर्ट       |                                                      |
| settings         | सेटिंग       |                                                      |
| beta             | बीटा         |                                                      |

## Import and export

| English   | Hindi     | Notes                                   |
| --------- | --------- | --------------------------------------- |
| import    | इम्पोर्ट  |                                         |
| export    | एक्सपोर्ट |                                         |
| file      | फ़ाइल     |                                         |
| row       | पंक्ति    | Rows to skip _छोड़ने वाली पंक्तियाँ_.   |
| column    | कॉलम      |                                         |
| sheet     | शीट       |                                         |
| parsing   | पार्सिंग  |                                         |
| duplicate | डुप्लिकेट | Possible duplicate _संभावित डुप्लिकेट_. |
| warning   | चेतावनी   |                                         |
| discard   | छोड़ दें  |                                         |

## Statistics

| English       | Hindi       | Notes |
| ------------- | ----------- | ----- |
| statistics    | आँकड़े      |       |
| cash flow     | नकदी प्रवाह |       |
| projections   | अनुमान      |       |
| reports       | रिपोर्ट     |       |
| daily average | दैनिक औसत   |       |
| comparison    | तुलना       |       |

## Actions and buttons

| English   | Hindi          | Notes                                                         |
| --------- | -------------- | ------------------------------------------------------------- |
| create    | बनाएँ          | Object then verb: _रिकॉर्ड बनाएँ_, _वॉलेट बनाएँ_.             |
| new       | नया            | _नया रिकॉर्ड_, _नया उधार_.                                    |
| edit      | संपादित करें   |                                                               |
| save      | सहेजें         |                                                               |
| add       | जोड़ें         |                                                               |
| delete    | हटाएँ          |                                                               |
| remove    | हटाएँ          | Also for taking something out of a set, as in _हिस्सा हटाएँ_. |
| cancel    | रद्द करें      |                                                               |
| confirm   | पुष्टि करें    |                                                               |
| close     | बंद करें       |                                                               |
| choose    | चुनें          |                                                               |
| back      | वापस जाएँ      |                                                               |
| done      | हो गया         |                                                               |
| duplicate | डुप्लिकेट करें | Copying a wallet into a separate one.                         |
| forget    | भूल जाएँ       |                                                               |
| revoke    | अधिकार हटाएँ   |                                                               |

## Style rules

- Address the reader with **आप**, with the polite imperative in _-एँ_: _बनाएँ_, _हटाएँ_. Keep the warm tone of the English.
- Use the English word, written in Devanagari, where everyday Hindi uses it for the app's technical terms: _वॉलेट_, _सिंक_, _बैकअप_, _यूज़र_. Keep the Hindi word where one is common: _आय_, _खर्च_, _उधार_.
- Write the nukta: _तारीख़_, _फ़ाइल_, _ऑफ़लाइन_.
- A plural message has two branches: the first for 0 and 1, the second for any higher count.
- Size a label to the English one.
