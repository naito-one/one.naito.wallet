# Chinese glossary

How `frontend/i18n/locales/zh.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference.

When a term changes, edit `zh.ts` and this file in the same change.

## Money and records

| English                  | Chinese      | Notes                                                                                                                   |
| ------------------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | 记录         | One income, expense, transfer or settlement entry.                                                                      |
| income                   | 收入         |                                                                                                                         |
| expense                  | 支出         |                                                                                                                         |
| transfer                 | 转账         | A transfer between two accounts of the wallet.                                                                          |
| transfer outside         | 外部转账     | The account itself is _外部_.                                                                                           |
| settle                   | 结清         | Kind of record that settles a debt.                                                                                     |
| kind                     | 类型         | _记录类型_.                                                                                                             |
| adjustment               | 调整         |                                                                                                                         |
| payee                    | 收款方       | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | 付款方       | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | 金额         | Received amount _到账金额_.                                                                                             |
| description              | 说明         |                                                                                                                         |
| date and time            | 日期和时间   |                                                                                                                         |
| balance                  | 余额         | Opening balance _期初余额_, current balance _当前余额_, balance as of _余额截至_.                                       |
| currency                 | 货币         | Main currency _主货币_, custom currency _自定义货币_.                                                                   |
| exchange rate            | 汇率         |                                                                                                                         |
| split (a record)         | 分摊         | Split with _分摊对象_, split evenly _平均分摊_.                                                                         |
| planned payment          | 计划付款     |                                                                                                                         |
| plan a payment           | 计划一笔付款 | _计划还款_ for a debt.                                                                                                  |
| recurrence               | 重复         | One-time _一次性_.                                                                                                      |
| auto validate            | 自动确认     | Used for the field and the badge.                                                                                       |
| pending approval         | 待您批准     |                                                                                                                         |
| validate                 | 记入账目     | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | 跳过         | Skipped _已跳过_, unskip _取消跳过_.                                                                                    |
| all time                 | 全部时间     |                                                                                                                         |
| time span                | 时间范围     |                                                                                                                         |
| today, yesterday         | 今天, 昨天   |                                                                                                                         |

## Wallet structure

| English         | Chinese    | Notes                                                                                                                                  |
| --------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| wallet          | 钱包       | Shared wallet _共享钱包_, leave _退出_.                                                                                                |
| account (money) | 账户       | A bank account, cash, a card.                                                                                                          |
| category        | 分类       | Subcategory _子分类_, parent _上级_, unknown _未知分类_.                                                                               |
| label           | 标签       |                                                                                                                                        |
| budget          | 预算       | Budgeted _预算_, recorded _已记录_, amount per period _每期金额_.                                                                      |
| rollover        | 结转       | What a budget period leaves unspent or overspends, carried into the next one. Roll over and rolls over _结转_, with rollover _含结转_. |
| debt            | 债务       | Lent _借出_, borrowed _借入_.                                                                                                          |
| settled         | 已结清     | Once the balance is back to zero.                                                                                                      |
| closed          | 已关闭     | Open _未结清_, reopen _重新开启_.                                                                                                      |
| forgive a debt  | 免除债务   |                                                                                                                                        |
| repayment       | 还款       |                                                                                                                                        |
| period          | 期间       | Past period _过往期间_.                                                                                                                |
| semester        | 半年       | Last half-year _上半年_.                                                                                                               |
| length          | 时长       | A budget's period length.                                                                                                              |
| overview        | 概览       | Page title of a wallet.                                                                                                                |
| filters, sort   | 筛选, 排序 | Sort options read _按名称_, _最近_.                                                                                                    |
| search          | 搜索       |                                                                                                                                        |

## Sharing and security

| English               | Chinese              | Notes                                                           |
| --------------------- | -------------------- | --------------------------------------------------------------- |
| user                  | 用户                 |                                                                 |
| known user            | 已知用户             |                                                                 |
| nickname              | 昵称                 |                                                                 |
| greeting link         | 问候链接             | Sets up and verifies the identity of the person you share with. |
| invite link           | 邀请链接             | Opens a signup.                                                 |
| secure channel        | 安全渠道             |                                                                 |
| verify                | 验证                 | Checking known users is _检查_.                                 |
| access level          | 访问级别             | Can view _可查看_, can edit _可编辑_, revoke _撤销_.            |
| share                 | 共享                 |                                                                 |
| owner                 | 所有者               | Of a wallet.                                                    |
| device                | 设备                 | Trust this device _信任此设备_.                                 |
| key replacement       | 密钥更换             | Never _轮换_. Take over _接管_.                                 |
| session               | 会话                 |                                                                 |
| storage               | 存储空间             | Storage full _存储空间已满_.                                    |
| sync                  | 同步                 | Busy _正在与云端同步_.                                          |
| offline               | 离线                 | The offline version _离线版_.                                   |
| encryption            | 加密                 | _端到端加密_.                                                   |
| username, password    | 用户名, 密码         |                                                                 |
| login, logout, signup | 登录, 退出登录, 注册 | Failed _登录失败_.                                              |
| backup                | 备份                 |                                                                 |
| data persistence      | 数据持久化           |                                                                 |
| tour                  | 导览                 |                                                                 |

## Account and subscription

| English          | Chinese  | Notes                                           |
| ---------------- | -------- | ----------------------------------------------- |
| account (login)  | 账户     | Same word as a bank account, as in English.     |
| subscription     | 订阅     |                                                 |
| top-up           | 充值     | One-time _一次性充值_, automatic _自动_.        |
| time (paid time) | 时长     | Add time _增加时长_, no time left _无剩余时长_. |
| trial            | 试用     | Start free trial _开始免费试用_.                |
| store            | 应用商店 | On Google Play or the App Store.                |
| payment method   | 付款方式 |                                                 |
| transaction ID   | 交易编号 |                                                 |
| support          | 支持     |                                                 |
| settings         | 设置     |                                                 |
| beta             | 测试     | Open beta _公开测试_.                           |

## Import and export

| English   | Chinese | Notes                          |
| --------- | ------- | ------------------------------ |
| import    | 导入    |                                |
| export    | 导出    |                                |
| file      | 文件    |                                |
| row       | 行      | Rows to skip _跳过的行数_.     |
| column    | 列      | _第 {position} 列_.            |
| sheet     | 工作表  |                                |
| parsing   | 解析    |                                |
| duplicate | 重复    | Possible duplicate _可能重复_. |
| warning   | 警告    |                                |
| discard   | 放弃    |                                |

## Statistics

| English       | Chinese | Notes |
| ------------- | ------- | ----- |
| statistics    | 统计    |       |
| cash flow     | 现金流  |       |
| projections   | 预测    |       |
| reports       | 报表    |       |
| daily average | 日均    |       |
| comparison    | 对比    |       |

## Actions and buttons

| English   | Chinese | Notes                                            |
| --------- | ------- | ------------------------------------------------ |
| create    | 创建    | _创建记录_, _创建钱包_.                          |
| new       | 新      | _新记录_, _新债务_.                              |
| edit      | 编辑    |                                                  |
| save      | 保存    |                                                  |
| add       | 添加    |                                                  |
| delete    | 删除    |                                                  |
| remove    | 移除    | Taking something out of a set, as in _移除分摊_. |
| cancel    | 取消    |                                                  |
| confirm   | 确认    |                                                  |
| close     | 关闭    |                                                  |
| choose    | 请选择  |                                                  |
| back      | 返回    |                                                  |
| done      | 完成    |                                                  |
| duplicate | 复制    | Copying a wallet into a separate one.            |
| forget    | 移除    | A known user. Same word as remove.               |
| revoke    | 撤销    |                                                  |

## Style rules

- Address the reader with **您**, and keep the warm tone of the English.
- Use full-width punctuation: _，。：？！_ and quotes “…”.
- A plural message has one branch, used for every count.
- Size a label to the English one. Chinese runs shorter, so a label never needs abbreviating.
