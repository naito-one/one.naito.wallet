# Arabic glossary

How `frontend/i18n/locales/ar.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference.

When a term changes, edit `ar.ts` and this file in the same change.

## Money and records

| English                  | Arabic                      | Notes                                                                                                                   |
| ------------------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | سجل، السجلات                | One income, expense, transfer or settlement entry.                                                                      |
| income                   | الدخل (section)، دخل (kind) | Definite for sections, tabs and filters; indefinite for the kind of a single record.                                    |
| expense                  | المصروفات، مصروف            | Same split as income.                                                                                                   |
| transfer                 | تحويل                       | A transfer between two accounts of the wallet.                                                                          |
| transfer outside         | تحويل خارجي                 | The account itself is _خارجي_.                                                                                          |
| settle                   | سداد                        | Kind of record that settles a debt.                                                                                     |
| kind                     | نوع                         | _نوع السجلات_.                                                                                                          |
| adjustment               | تسوية                       |                                                                                                                         |
| payee                    | المستفيد                    | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | الدافع                      | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | المبلغ                      | Received amount _المبلغ المستلَم_.                                                                                      |
| description              | الوصف                       |                                                                                                                         |
| date and time            | التاريخ والوقت              |                                                                                                                         |
| balance                  | الرصيد                      | Opening balance _الرصيد الافتتاحي_, current balance _الرصيد الحالي_, balance as of _الرصيد في تاريخ_.                   |
| currency                 | العملة                      | Main currency _العملة الرئيسية_, custom currency _عملة مخصّصة_.                                                         |
| exchange rate            | سعر الصرف                   |                                                                                                                         |
| split (a record)         | تقسيم                       | Split with _التقسيم مع_, split evenly _تقسيم بالتساوي_, a share _الحصة_.                                                |
| planned payment          | دفعة مخطّطة                 |                                                                                                                         |
| plan a payment           | تخطيط دفعة                  | _تخطيط سداد_ for a debt.                                                                                                |
| recurrence               | التكرار                     | One-time _مرة واحدة_.                                                                                                   |
| auto validate            | تسجيل تلقائي                | Used for the field and the badge.                                                                                       |
| pending approval         | بانتظار موافقتك             |                                                                                                                         |
| validate                 | سجّلها                      | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | تخطّي                       | Skipped _متخطّاة_, unskip _إلغاء تخطّي_.                                                                                |
| all time                 | كل الأوقات                  |                                                                                                                         |
| time span                | الفترة الزمنية              |                                                                                                                         |
| today, yesterday         | اليوم، أمس                  |                                                                                                                         |

## Wallet structure

| English         | Arabic             | Notes                                                                                                                                                     |
| --------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| wallet          | محفظة              | Shared wallet _محفظة مشتركة_, leave _مغادرة_.                                                                                                             |
| account (money) | حساب               | A bank account, cash, a card.                                                                                                                             |
| category        | فئة                | Subcategory _فئة فرعية_, parent _داخل_, unknown _فئة غير معروفة_.                                                                                         |
| label           | وسم                |                                                                                                                                                           |
| budget          | ميزانية            | Budgeted _المتوقّع_, recorded _المسجّل_, amount per period _المبلغ لكل فترة_.                                                                             |
| rollover        | ترحيل              | What a budget period leaves unspent or overspends, carried into the next one. Roll over _ترحيل الرصيد_, rolls over _يُرحَّل_, with rollover _مع الترحيل_. |
| debt            | دين                | Lent _مُقرَضة_, borrowed _مُقترَضة_.                                                                                                                      |
| settled         | مسدَّد             | Once the balance is back to zero.                                                                                                                         |
| closed          | مغلقة              | Open _المفتوحة_, reopen _إعادة فتح_.                                                                                                                      |
| forgive a debt  | التنازل عن الدين   |                                                                                                                                                           |
| repayment       | سداد               | Same word as settle.                                                                                                                                      |
| period          | فترة               | Past period _فترة سابقة_.                                                                                                                                 |
| semester        | نصف سنة            | This half-year _نصف السنة هذا_.                                                                                                                           |
| length          | المدة              | A budget's period length.                                                                                                                                 |
| overview        | نظرة عامة          | Page title of a wallet.                                                                                                                                   |
| filters, sort   | المرشّحات، الترتيب | Sort options read _حسب الاسم_, _الأحدث_.                                                                                                                  |
| search          | بحث                |                                                                                                                                                           |

## Sharing and security

| English               | Arabic                                 | Notes                                                                    |
| --------------------- | -------------------------------------- | ------------------------------------------------------------------------ |
| user                  | مستخدم                                 |                                                                          |
| known user            | مستخدم معروف                           |                                                                          |
| nickname              | الاسم المستعار                         |                                                                          |
| greeting link         | رابط التحية                            | Sets up and verifies the identity of the person you share with.          |
| invite link           | رابط دعوة                              | Opens a signup.                                                          |
| secure channel        | قناة آمنة                              |                                                                          |
| verify                | التحقق                                 |                                                                          |
| access level          | مستوى الوصول                           | Can view _يمكنه العرض_, can edit _يمكنه التعديل_, revoke _إلغاء الوصول_. |
| share                 | مشاركة                                 |                                                                          |
| owner                 | مالك                                   | Of a wallet.                                                             |
| device                | جهاز                                   | Trust this device _الوثوق بهذا الجهاز_.                                  |
| key replacement       | استبدال المفاتيح                       | Never _تدوير_. Take over _استلام_.                                       |
| session               | جلسة                                   |                                                                          |
| storage               | التخزين                                | Storage full _التخزين ممتلئ_.                                            |
| sync                  | المزامنة                               | Busy _جارٍ المزامنة مع السحابة_.                                         |
| offline               | غير متصل                               | The offline version _النسخة بلا اتصال_.                                  |
| encryption            | التشفير                                | _تشفير من طرف إلى طرف_.                                                  |
| username, password    | اسم المستخدم، كلمة المرور              |                                                                          |
| login, logout, signup | تسجيل الدخول، تسجيل الخروج، إنشاء حساب | Failed _فشل تسجيل الدخول_.                                               |
| backup                | نسخة احتياطية                          |                                                                          |
| data persistence      | استمرارية البيانات                     |                                                                          |
| tour                  | الجولة                                 |                                                                          |

## Account and subscription

| English          | Arabic           | Notes                                              |
| ---------------- | ---------------- | -------------------------------------------------- |
| account (login)  | حساب             | Same word as a bank account, as in English.        |
| subscription     | الاشتراك         | Subscribe _اشتراك_.                                |
| top-up           | الشحن            | One-time _شحن لمرة واحدة_, automatic _تلقائي_.     |
| time (paid time) | الوقت            | Add time _إضافة وقت_, no time left _لا وقت متبقٍ_. |
| trial            | التجربة          | Start free trial _ابدأ التجربة المجانية_.          |
| store            | المتجر           | On Google Play or the App Store.                   |
| payment method   | وسيلة الدفع      |                                                    |
| transaction ID   | معرّف المعاملة   |                                                    |
| support          | الدعم            |                                                    |
| settings         | الإعدادات        |                                                    |
| beta             | النسخة التجريبية |                                                    |

## Import and export

| English   | Arabic    | Notes                             |
| --------- | --------- | --------------------------------- |
| import    | الاستيراد |                                   |
| export    | التصدير   |                                   |
| file      | ملف       |                                   |
| row       | صف        | Rows to skip _صفوف تُتخطّى_.      |
| column    | العمود    |                                   |
| sheet     | الورقة    |                                   |
| parsing   | التحليل   |                                   |
| duplicate | مكرّر     | Possible duplicate _مكرّر محتمل_. |
| warning   | تحذير     |                                   |
| discard   | تجاهل     |                                   |

## Statistics

| English       | Arabic         | Notes |
| ------------- | -------------- | ----- |
| statistics    | الإحصاءات      |       |
| cash flow     | التدفق النقدي  |       |
| projections   | التوقعات       |       |
| reports       | التقارير       |       |
| daily average | المتوسط اليومي |       |
| comparison    | المقارنة       |       |

## Actions and buttons

| English   | Arabic       | Notes                                               |
| --------- | ------------ | --------------------------------------------------- |
| create    | إنشاء        | _إنشاء سجل_, _إنشاء محفظة_.                         |
| new       | جديد، جديدة  | Agrees with the noun: _سجل جديد_, _دين جديد_.       |
| edit      | تعديل        |                                                     |
| save      | حفظ          |                                                     |
| add       | إضافة        |                                                     |
| delete    | حذف          |                                                     |
| remove    | إزالة        | Taking something out of a set, as in _إزالة الحصة_. |
| cancel    | إلغاء        |                                                     |
| confirm   | تأكيد        |                                                     |
| close     | إغلاق        |                                                     |
| choose    | اختر         |                                                     |
| back      | رجوع         |                                                     |
| done      | تم           |                                                     |
| duplicate | نسخ          | Copying a wallet into a separate one.               |
| forget    | نسيان        |                                                     |
| revoke    | إلغاء الوصول |                                                     |

## Style rules

- A button or label is a verbal noun: _إنشاء سجل_, _حذف_. A sentence addresses the reader in the masculine singular, the generic form: _اختر_, _سجّل الدخول_. Keep the warm tone of the English.
- Use the Arabic comma _،_ and quotes «…».
- A plural message has six branches: zero, one, two, few (3–10), many (11–99) and other (100, 101, 102…).
- Size a label to the English one.
