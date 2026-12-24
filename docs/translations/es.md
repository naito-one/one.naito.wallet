# Spanish glossary

How `frontend/i18n/locales/es.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference. Articles are given so a sentence built around the term agrees with it.

When a term changes, edit `es.ts` and this file in the same change.

## Money and records

| English                  | Spanish                                   | Notes                                                                                                                   |
| ------------------------ | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | el registro, los registros                | One income, expense, transfer or settlement entry.                                                                      |
| income                   | los ingresos (section), el ingreso (kind) | Plural for sections, tabs and filters; singular for the kind of a single record.                                        |
| expense                  | los gastos, el gasto                      | Same split as income.                                                                                                   |
| transfer                 | la transferencia                          | A transfer between two accounts of the wallet. A SEPA bank transfer is _transferencia SEPA_.                            |
| transfer outside         | la transferencia externa                  | The account itself is _Exterior_.                                                                                       |
| settle                   | saldar                                    | Kind of record that settles a debt.                                                                                     |
| kind                     | el tipo                                   | _Tipo de registros_.                                                                                                    |
| adjustment               | el ajuste                                 |                                                                                                                         |
| payee                    | el beneficiario                           | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | el pagador                                | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | el importe                                | Received amount _Importe recibido_.                                                                                     |
| description              | la descripción                            |                                                                                                                         |
| date and time            | fecha y hora                              |                                                                                                                         |
| balance                  | el saldo                                  | Opening balance _Saldo inicial_, current balance _Saldo actual_, balance as of _Saldo a fecha de_.                      |
| currency                 | la moneda                                 | Main currency _Moneda principal_, custom currency _Moneda personalizada_.                                               |
| exchange rate            | el tipo de cambio                         |                                                                                                                         |
| split (a record)         | dividir                                   | Split with _Dividir con_, split evenly _Dividir a partes iguales_, a share _la parte_.                                  |
| planned payment          | el pago programado                        |                                                                                                                         |
| plan a payment           | programar un pago                         | _Programar una devolución_ for a debt.                                                                                  |
| recurrence               | la recurrencia                            | One-time _Una vez_.                                                                                                     |
| auto validate            | validar automáticamente                   | The badge next to a planned payment says _Validación automática_.                                                       |
| pending approval         | pendiente de su aprobación                |                                                                                                                         |
| validate                 | registrar                                 | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | omitir                                    | Skipped _Omitido_, unskip _No omitir este pago_.                                                                        |
| all time                 | todo el historial                         |                                                                                                                         |
| time span                | el periodo de tiempo                      |                                                                                                                         |
| today, yesterday         | hoy, ayer                                 |                                                                                                                         |

## Wallet structure

| English         | Spanish              | Notes                                                                                                                                                              |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| wallet          | la cartera           | Shared wallet _Cartera compartida_, leave _salir_.                                                                                                                 |
| account (money) | la cuenta            | A bank account, cash, a card.                                                                                                                                      |
| category        | la categoría         | Subcategory _subcategoría_, parent _Dentro de_, unknown _Categoría desconocida_.                                                                                   |
| label           | la etiqueta          |                                                                                                                                                                    |
| budget          | el presupuesto       | Budgeted _Presupuestado_, recorded _Registrado_, amount per period _Importe por periodo_.                                                                          |
| rollover        | el arrastre          | What a budget period leaves unspent or overspends, carried into the next one. Roll over _Arrastrar saldo_, rolls over _Se arrastra_, with rollover _Con arrastre_. |
| debt            | la deuda             | Lent _Prestado_, borrowed _Recibido en préstamo_.                                                                                                                  |
| settled         | saldada              | Once the balance is back to zero.                                                                                                                                  |
| closed          | cerrada              | Open _abiertas_, reopen _reabrir_.                                                                                                                                 |
| forgive a debt  | perdonar la deuda    |                                                                                                                                                                    |
| repayment       | la devolución        |                                                                                                                                                                    |
| period          | el periodo           | Past period _Periodo pasado_.                                                                                                                                      |
| semester        | el semestre          |                                                                                                                                                                    |
| length          | la duración          | A budget's period length.                                                                                                                                          |
| overview        | el resumen           | Page title of a wallet.                                                                                                                                            |
| filters, sort   | los filtros, ordenar | Sort options read _Por nombre_, _Más recientes_.                                                                                                                   |
| search          | buscar               |                                                                                                                                                                    |

## Sharing and security

| English               | Spanish                                    | Notes                                                            |
| --------------------- | ------------------------------------------ | ---------------------------------------------------------------- |
| user                  | el usuario                                 | Another user of the app, and also the username field, _Usuario_. |
| known user            | el usuario conocido                        |                                                                  |
| nickname              | el apodo                                   |                                                                  |
| greeting link         | el enlace de saludo                        | Sets up and verifies the identity of the person you share with.  |
| invite link           | el enlace de invitación                    | Opens a signup.                                                  |
| secure channel        | el canal seguro                            |                                                                  |
| verify                | verificar                                  | Checking known users is _comprobar_.                             |
| access level          | el nivel de acceso                         | Can view _Puede ver_, can edit _Puede editar_, revoke _revocar_. |
| share                 | compartir                                  |                                                                  |
| owner                 | el propietario                             | Of a wallet.                                                     |
| device                | el dispositivo                             | Trust this device _Confiar en este dispositivo_.                 |
| key replacement       | el reemplazo de claves                     | Never _rotación_. Take over _asumir_.                            |
| session               | la sesión                                  |                                                                  |
| storage               | el almacenamiento                          | Storage full _almacenamiento lleno_.                             |
| sync                  | sincronizar                                | Busy _Sincronizando con la nube_.                                |
| offline               | sin conexión                               | The offline version _la versión sin conexión_.                   |
| encryption            | el cifrado                                 | _Cifrado de extremo a extremo_.                                  |
| username, password    | el usuario, la contraseña                  |                                                                  |
| login, logout, signup | iniciar sesión, cerrar sesión, registrarse | Failed _Error al iniciar sesión_.                                |
| backup                | la copia de seguridad                      |                                                                  |
| data persistence      | la persistencia de los datos               |                                                                  |
| tour                  | la guía                                    |                                                                  |

## Account and subscription

| English          | Spanish              | Notes                                                |
| ---------------- | -------------------- | ---------------------------------------------------- |
| account (login)  | la cuenta            | Same word as a bank account, as in English.          |
| subscription     | la suscripción       | Subscribe _Suscribirse_.                             |
| top-up           | la recarga           | One-time _Recarga única_, automatic _Automática_.    |
| time (paid time) | el tiempo            | Add time _Añadir tiempo_, no time left _sin tiempo_. |
| trial            | la prueba            | Start free trial _Empezar prueba gratuita_.          |
| store            | la tienda            | On Google Play or the App Store.                     |
| payment method   | el método de pago    |                                                      |
| transaction ID   | el ID de transacción |                                                      |
| support          | el soporte           |                                                      |
| settings         | los ajustes          |                                                      |
| beta             | la beta              |                                                      |

## Import and export

| English   | Spanish      | Notes                                                                      |
| --------- | ------------ | -------------------------------------------------------------------------- |
| import    | importar     |                                                                            |
| export    | exportar     |                                                                            |
| file      | el archivo   |                                                                            |
| row       | la fila      | Rows to skip _Filas a omitir_, rows without an account _Filas sin cuenta_. |
| column    | la columna   |                                                                            |
| sheet     | la hoja      |                                                                            |
| parsing   | la lectura   |                                                                            |
| duplicate | el duplicado | Possible duplicate _Posible duplicado_.                                    |
| warning   | el aviso     |                                                                            |
| discard   | descartar    |                                                                            |

## Statistics

| English       | Spanish          | Notes |
| ------------- | ---------------- | ----- |
| statistics    | las estadísticas |       |
| cash flow     | el flujo de caja |       |
| projections   | las proyecciones |       |
| reports       | los informes     |       |
| daily average | la media diaria  |       |
| comparison    | la comparación   |       |

## Actions and buttons

| English   | Spanish      | Notes                                                   |
| --------- | ------------ | ------------------------------------------------------- |
| create    | crear        | Verb then noun: _Crear registro_, _Crear cartera_.      |
| new       | nuevo, nueva | Agrees with the noun: _Nuevo registro_, _Nueva deuda_.  |
| edit      | editar       |                                                         |
| save      | guardar      |                                                         |
| add       | añadir       |                                                         |
| delete    | eliminar     |                                                         |
| remove    | quitar       | Taking something out of a set, as in _Quitar la parte_. |
| cancel    | cancelar     |                                                         |
| confirm   | confirmar    |                                                         |
| close     | cerrar       |                                                         |
| choose    | elegir       |                                                         |
| back      | volver       |                                                         |
| done      | listo        |                                                         |
| duplicate | duplicar     | Copying a wallet into a separate one.                   |
| forget    | olvidar      |                                                         |
| revoke    | revocar      |                                                         |

## Style rules

- Address the reader formally with **usted**, and keep the warm tone of the English.
- Prefer wording that is not gendered at all, such as _una de las primeras personas_ rather than _uno de los primeros_.
- Questions and exclamations open with _¿_ and _¡_. Quotes are straight: _"cerradas"_.
- A plural message has two branches: the first for 1, the second for every other count, 0 included.
- Size a label to the English one. Spanish runs longer, so drop an article rather than wrap a button.
