# Russian glossary

How `frontend/i18n/locales/ru.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference. Gender is given where a sentence built around the term has to agree with it.

When a term changes, edit `ru.ts` and this file in the same change.

## Money and records

| English                  | Russian                        | Notes                                                                                                                   |
| ------------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | запись (f.), записи            | One income, expense, transfer or settlement entry.                                                                      |
| income                   | доходы (section), доход (kind) | Plural for sections, tabs and filters; singular for the kind of a single record.                                        |
| expense                  | расходы, расход                | Same split as income.                                                                                                   |
| transfer                 | перевод                        | A transfer between two accounts of the wallet, and also a SEPA bank transfer.                                           |
| transfer outside         | внешний перевод                | The account itself is _Вне кошелька_.                                                                                   |
| settle                   | погашение                      | Kind of record that settles a debt.                                                                                     |
| kind                     | тип                            | _Тип записей_.                                                                                                          |
| adjustment               | корректировка                  |                                                                                                                         |
| payee                    | получатель                     | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | плательщик                     | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | сумма                          | Received amount _Полученная сумма_.                                                                                     |
| description              | описание                       |                                                                                                                         |
| date and time            | дата и время                   |                                                                                                                         |
| balance                  | баланс                         | Opening balance _Начальный баланс_, current balance _Текущий баланс_, balance as of _Баланс на_.                        |
| currency                 | валюта                         | Main currency _Основная валюта_, custom currency _Своя валюта_.                                                         |
| exchange rate            | курс обмена                    |                                                                                                                         |
| split (a record)         | разделить                      | Split with _Разделить с_, split evenly _Разделить поровну_, a share _доля_.                                             |
| planned payment          | плановый платёж                |                                                                                                                         |
| plan a payment           | запланировать платёж           | _Запланировать возврат_ for a debt.                                                                                     |
| recurrence               | повторение                     | One-time _Разовая_.                                                                                                     |
| auto validate            | автоподтверждение              | Used for the field and the badge.                                                                                       |
| pending approval         | ждёт вашего подтверждения      |                                                                                                                         |
| validate                 | записать                       | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | пропустить                     | Skipped _Пропущен_, unskip _Вернуть платёж_.                                                                            |
| all time                 | за всё время                   |                                                                                                                         |
| time span                | период                         |                                                                                                                         |
| today, yesterday         | сегодня, вчера                 |                                                                                                                         |

## Wallet structure

| English         | Russian             | Notes                                                                                                                                                                        |
| --------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| wallet          | кошелёк             | Shared wallet _Общий кошелёк_, leave _покинуть_.                                                                                                                             |
| account (money) | счёт                | A bank account, cash, a card.                                                                                                                                                |
| category        | категория           | Subcategory _подкатегория_, parent _Внутри_, unknown _Неизвестная категория_.                                                                                                |
| label           | метка               |                                                                                                                                                                              |
| budget          | бюджет              | Budgeted _По бюджету_, recorded _Записано_, amount per period _Сумма за период_.                                                                                             |
| rollover        | перенос остатка     | What a budget period leaves unspent or overspends, carried into the next one. Roll over _Переносить остаток_, rolls over _С переносом_, with rollover _С переносом остатка_. |
| debt            | долг                | Lent _Дано в долг_, borrowed _Взято в долг_.                                                                                                                                 |
| settled         | погашен             | Once the balance is back to zero.                                                                                                                                            |
| closed          | закрыто             | Open _Открытые_, reopen _открыть снова_.                                                                                                                                     |
| forgive a debt  | простить долг       |                                                                                                                                                                              |
| repayment       | возврат             |                                                                                                                                                                              |
| period          | период              | Past period _Прошлый период_.                                                                                                                                                |
| semester        | полугодие           |                                                                                                                                                                              |
| length          | длина               | A budget's period length.                                                                                                                                                    |
| overview        | обзор               | Page title of a wallet.                                                                                                                                                      |
| filters, sort   | фильтры, сортировка | Sort options read _По названию_, _Сначала новые_.                                                                                                                            |
| search          | поиск               |                                                                                                                                                                              |

## Sharing and security

| English               | Russian                  | Notes                                                              |
| --------------------- | ------------------------ | ------------------------------------------------------------------ |
| user                  | пользователь             |                                                                    |
| known user            | известный пользователь   |                                                                    |
| nickname              | псевдоним                |                                                                    |
| greeting link         | ссылка-приветствие       | Sets up and verifies the identity of the person you share with.    |
| invite link           | ссылка-приглашение       | Opens a signup.                                                    |
| secure channel        | защищённый канал         |                                                                    |
| verify                | проверить                |                                                                    |
| access level          | уровень доступа          | Can view _Просмотр_, can edit _Редактирование_, revoke _отозвать_. |
| share                 | поделиться               |                                                                    |
| owner                 | владелец                 | Of a wallet.                                                       |
| device                | устройство               | Trust this device _Доверять этому устройству_.                     |
| key replacement       | смена ключей             | Never _ротация_. Take over _перехватить_.                          |
| session               | сеанс                    |                                                                    |
| storage               | хранилище                | Storage full _хранилище заполнено_.                                |
| sync                  | синхронизация            | Busy _Синхронизация с облаком_.                                    |
| offline               | офлайн                   | The offline version _офлайн-версия_.                               |
| encryption            | шифрование               | _Сквозное шифрование_.                                             |
| username, password    | имя пользователя, пароль |                                                                    |
| login, logout, signup | вход, выйти, регистрация | Failed _Не удалось войти_.                                         |
| backup                | резервная копия          |                                                                    |
| data persistence      | сохранение данных        |                                                                    |
| tour                  | подсказки                |                                                                    |

## Account and subscription

| English          | Russian        | Notes                                                        |
| ---------------- | -------------- | ------------------------------------------------------------ |
| account (login)  | аккаунт        | Never _счёт_, which is a bank account.                       |
| subscription     | подписка       |                                                              |
| top-up           | пополнение     | One-time _Разовое пополнение_, automatic _Автоматическое_.   |
| time (paid time) | время          | Add time _Добавить время_, no time left _время закончилось_. |
| trial            | пробный период | Start free trial _Начать бесплатный период_.                 |
| store            | магазин        | On Google Play or the App Store.                             |
| payment method   | способ оплаты  |                                                              |
| transaction ID   | ID транзакции  |                                                              |
| support          | поддержка      |                                                              |
| settings         | настройки      |                                                              |
| beta             | бета           |                                                              |

## Import and export

| English   | Russian        | Notes                                                                           |
| --------- | -------------- | ------------------------------------------------------------------------------- |
| import    | импорт         |                                                                                 |
| export    | экспорт        |                                                                                 |
| file      | файл           |                                                                                 |
| row       | строка         | Rows to skip _Строки для пропуска_, rows without an account _Строки без счёта_. |
| column    | столбец        |                                                                                 |
| sheet     | лист           |                                                                                 |
| parsing   | разбор         |                                                                                 |
| duplicate | дубликат       | Possible duplicate _Возможный дубликат_.                                        |
| warning   | предупреждение |                                                                                 |
| discard   | отменить       |                                                                                 |

## Statistics

| English       | Russian           | Notes |
| ------------- | ----------------- | ----- |
| statistics    | статистика        |       |
| cash flow     | денежный поток    |       |
| projections   | прогноз           |       |
| reports       | отчёты            |       |
| daily average | в среднем за день |       |
| comparison    | сравнение         |       |

## Actions and buttons

| English   | Russian      | Notes                                                         |
| --------- | ------------ | ------------------------------------------------------------- |
| create    | создать      | Verb then noun: _Создать запись_, _Создать кошелёк_.          |
| new       | новый, новая | Agrees with the noun: _Новая запись_, _Новый долг_.           |
| edit      | изменить     |                                                               |
| save      | сохранить    |                                                               |
| add       | добавить     |                                                               |
| delete    | удалить      |                                                               |
| remove    | удалить      | Also for taking something out of a set, as in _Удалить долю_. |
| cancel    | отмена       |                                                               |
| confirm   | подтвердить  |                                                               |
| close     | закрыть      |                                                               |
| choose    | выбрать      |                                                               |
| back      | назад        |                                                               |
| done      | готово       |                                                               |
| duplicate | дублировать  | Copying a wallet into a separate one.                         |
| forget    | забыть       |                                                               |
| revoke    | отозвать     |                                                               |

## Style rules

- Address the reader with **вы**, lowercase, and keep the warm tone of the English.
- Prefer wording that is not gendered at all. The past tense agrees with the gender of its subject, so where the subject is the reader, use the present tense or a noun: _Вход_, _Не удалось войти_.
- Quotes are «…».
- A plural message has three branches: one (1, 21, 31…), few (2–4, 22–24…) and many (0, 5–20, 25–30…).
- Size a label to the English one. Russian runs longer, so pick the shorter word where two fit.
