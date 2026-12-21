import { DateTime } from 'luxon'
import { nameColor } from '~/utils'
import type { WalletExport } from '../import/one.naito.wallet'
import { WalletBuilder, ZONE, round2, type Time } from './builder'
import type { DemoOptions } from './personal'

const PARTNERS = ['Robin', 'Sasha']
const GAME = 'Tidewalker'

/**
 * A small studio shared by two partners, selling a video game, an art book and merch
 *
 * Small sales come in every week through the webshop and at conventions. Large income is rare and irregular: a crowdfunding campaign, a grant, the game's launch and its seasonal sales, commissions and competition prizes. The partners pay themselves a salary each quarter when the bank account allows it, and put money in before a large expense it can't cover. Budgets come last: the crowdfunding goal, monthly merch sales and software, yearly conventions, and the console port
 */
export function businessWallet(
  options: Pick<DemoOptions, 'start' | 'end'>,
): WalletExport {
  const w = new WalletBuilder({
    start:
      options.start ?? options.end.minus({ years: 2, months: 8, days: 29 }),
    end: options.end,
    anchor: DateTime.fromObject(
      { year: 2026, month: 11, day: 30 },
      { zone: ZONE },
    ),
    seed: 20240301,
    template: 'personal',
  })
  const { rng, start: START, now: NOW } = w
  const C = (name: string) => w.category(name)
  const fixed = w.fixed.bind(w)
  const at = w.at.bind(w)
  const chf = w.chf.bind(w)
  const GAME_LAUNCH = fixed(2025, 4, 10)
  const BOOK_RELEASE = fixed(2025, 3, 1)

  const BANK = w.addAccount('Business account', START)
  const SHOP = w.addAccount('Webshop', START.plus({ minutes: 1 }))
  // the colour derived from its name is the webshop's, give or take
  const CASH = w.addAccount('Cash box', START.plus({ minutes: 2 }), {
    color: '#3f9a50',
  })
  for (const name of ['Art book', GAME, 'Merch', 'Conventions']) {
    w.addLabel(name, START.plus({ minutes: 3 }))
  }

  const PRIZES = w.addCategory(
    'Prizes',
    'Income',
    'material-symbols:verified-outline-rounded',
  )
  const CONTRIBUTION = w.addCategory(
    'Partner contributions',
    'Income',
    'material-symbols:partner-exchange-outline-rounded',
  )
  w.addCategory(
    'Studio',
    null,
    'material-symbols:work-outline',
    nameColor('Freelancers'),
  )
  const SALARY = w.addCategory(
    'Partner salaries',
    'Studio',
    'material-symbols:payments-outline-rounded',
  )
  const PRODUCTION = w.addCategory(
    'Production, printing',
    'Studio',
    'material-symbols:package-2-outline',
  )
  const FREELANCERS = w.addCategory(
    'Freelancers',
    'Studio',
    'material-symbols:sign-language-outline-rounded',
  )
  const BOOTHS = w.addCategory(
    'Convention booths',
    'Studio',
    'material-symbols:other-admission-outline-rounded',
  )
  const SALE = C('Sale')
  const INVOICES = C('Wage, invoices')
  const GRANTS = C('Dues, grants')

  // --- planned payments -------------------------------------------------------
  w.plan(
    'Webshop plan',
    BANK,
    C('Software, apps, games'),
    -39,
    w.firstAfterStart(5),
    'FREQ=MONTHLY',
    { payee: 'Shopkeep', auto: true },
  )
  w.plan(
    'Creative suite',
    BANK,
    C('Software, apps, games'),
    -64.9,
    w.firstAfterStart(12),
    'FREQ=MONTHLY',
    { payee: 'Adobe', auto: true },
  )
  w.plan(
    'Website hosting',
    BANK,
    C('Internet'),
    -14,
    w.firstAfterStart(1),
    'FREQ=MONTHLY',
    { payee: 'Infomaniak', auto: true },
  )
  w.plan(
    'Business account package',
    BANK,
    C('Charges, Fees'),
    -10,
    w.firstAfterStart(28),
    'FREQ=MONTHLY',
    { auto: true },
  )
  w.plan(
    'Studio domain and mail',
    BANK,
    C('Internet'),
    -42,
    w.firstAfterStart(15, 3),
    'FREQ=YEARLY',
    { payee: 'Infomaniak' },
  )
  w.plan(
    'Liability insurance',
    BANK,
    C('Insurances'),
    -385,
    fixed(2025, 1, 20),
    'FREQ=YEARLY',
    { payee: 'Helvetia' },
  )
  w.plan(
    'Annual accounts',
    BANK,
    C('Advisory'),
    -950,
    fixed(2025, 4, 30),
    'FREQ=YEARLY',
    { payee: 'Treuhand Meier' },
  )
  w.plan(
    'Business taxes',
    BANK,
    C('Taxes'),
    -1200,
    fixed(2025, 9, 30),
    'FREQ=YEARLY',
    { amounts: () => -chf(600, 1800, 50) },
  )
  const nextBooth = fixed(2027, 1, 15)
  w.plan(
    `Booth Lausanne comic con ${nextBooth.year}`,
    BANK,
    BOOTHS,
    -480,
    nextBooth,
    null,
    {
      payee: 'Lausanne comic con',
      labels: ['Conventions'],
    },
  )

  // --- what happens on given days ---------------------------------------------
  const events = new Map<string, ((day: Time) => void)[]>()
  const on = (day: Time, fn: (day: Time) => void) => {
    const key = day.toISODate()!
    events.set(key, [...(events.get(key) ?? []), fn])
  }

  /**
   * Make sure the bank account holds `amount` plus 1000 on `day`. The partners put in what is missing, in steps of 500 each
   */
  const ensure = (day: Time, amount: number) => {
    const lacking = amount + 1000 - w.balance(BANK, day)
    if (lacking > 0) {
      const each = Math.ceil(lacking / 1000) * 500
      for (const partner of PARTNERS) {
        w.add(BANK, CONTRIBUTION, each, at(day.minus({ days: 2 }), 19), {
          description: 'to finance the next project',
          payee: partner,
        })
      }
    }
  }

  /**
   * Pay a large expense, which the partners finance if the bank account can't
   */
  const pay = (
    day: Time,
    category: string,
    value: number,
    description: string | null,
    payee: string | null,
    labels: string[] = [],
    account = BANK,
  ) => {
    if (account === BANK) {
      ensure(day, value)
    }
    w.spend(account, category, -value, at(day), description, payee, labels)
  }

  const earn = (
    day: Time,
    category: string,
    value: number,
    description: string,
    payee: string,
    labels: string[] = [],
  ) => w.add(BANK, category, value, at(day), { description, payee, labels })

  // opening contributions
  PARTNERS.forEach((partner, i) => {
    w.add(BANK, CONTRIBUTION, 2500, START.plus({ minutes: 10 + i }), {
      description: 'starting capital',
      payee: partner,
    })
  })

  // the art book: crowdfunding in autumn, printed in winter, shipped to backers in February
  on(fixed(2024, 10, 18), (d) =>
    earn(d, SALE, 16840.35, 'Crowdfunding payout, after fees', 'Kickstarter', [
      'Art book',
    ]),
  )
  on(fixed(2024, 9, 2), (d) =>
    pay(d, FREELANCERS, 450, 'Campaign video editing', 'Noa Film', [
      'Art book',
    ]),
  )
  on(fixed(2024, 11, 20), (d) =>
    pay(d, PRODUCTION, 2350, 'Print deposit, 30%', 'Druckerei Gasser', [
      'Art book',
    ]),
  )
  on(fixed(2025, 1, 24), (d) =>
    pay(d, PRODUCTION, 5480, 'Print run, 1200 copies', 'Druckerei Gasser', [
      'Art book',
    ]),
  )
  on(fixed(2025, 2, 3), (d) =>
    pay(d, PRODUCTION, 465.8, 'Mailers and packing material', 'Packhelp', [
      'Art book',
    ]),
  )
  ;[
    [fixed(2025, 2, 6), 1240.5],
    [fixed(2025, 2, 10), 1385.2],
    [fixed(2025, 2, 14), 712.9],
  ].forEach(([day, amount], i) => {
    on(day as Time, (d) =>
      pay(
        d,
        C('Postal services'),
        amount as number,
        `Backer shipping, batch ${i + 1}`,
        'La Poste',
        ['Art book'],
      ),
    )
  })

  // the game: a grant, freelancers, the launch, then payouts that fade and come back with each seasonal sale
  on(fixed(2024, 6, 14), (d) =>
    earn(
      d,
      GRANTS,
      8000,
      `Development grant for ${GAME}, first tranche`,
      'Cultural fund',
      [GAME],
    ),
  )
  on(fixed(2025, 6, 20), (d) =>
    earn(
      d,
      GRANTS,
      4000,
      `Development grant for ${GAME}, final tranche`,
      'Cultural fund',
      [GAME],
    ),
  )
  on(fixed(2024, 11, 5), (d) =>
    pay(d, C('Software, apps, games'), 92.35, 'Store page fee', 'Steam', [
      GAME,
    ]),
  )
  on(fixed(2025, 1, 15), (d) =>
    pay(d, FREELANCERS, 2600, 'Soundtrack', 'Elio Brandt', [GAME]),
  )
  on(fixed(2025, 3, 12), (d) =>
    pay(d, FREELANCERS, 820, 'German and French translation', 'Lingua Nord', [
      GAME,
    ]),
  )
  on(fixed(2025, 3, 28), (d) =>
    pay(d, C('Electronics, accessories'), 1149, 'Test devices', 'Digitec', [
      GAME,
    ]),
  )
  on(fixed(2025, 4, 2), (d) =>
    pay(d, FREELANCERS, 1500, 'Launch trailer', 'Noa Film', [GAME]),
  )
  on(fixed(2026, 2, 9), (d) =>
    pay(
      d,
      FREELANCERS,
      1200,
      'Port to consoles, first milestone',
      'Brightforge',
      [GAME],
    ),
  )

  /**
   * Steam sales of `month`, a date on its first day
   */
  const gameSales = (month: Time) => {
    if (month < GAME_LAUNCH.startOf('month')) {
      return 0
    }
    const age =
      (month.year - GAME_LAUNCH.year) * 12 + month.month - GAME_LAUNCH.month
    const base = 380 + 7400 / (1 + age) ** 1.6
    const seasonal =
      ({ 6: 2.6, 7: 1.4, 11: 1.6, 12: 2.4 } as Record<number, number>)[
        month.month
      ] ?? 1
    return round2(base * seasonal * rng.uniform(0.8, 1.2))
  }

  // prizes and commissions, irregular
  on(fixed(2024, 8, 26), (d) =>
    earn(d, PRIZES, 500, 'Game jam, second place', 'Swiss Game Jam', [GAME]),
  )
  on(fixed(2025, 5, 16), (d) =>
    earn(d, PRIZES, 2000, `Best indie game, for ${GAME}`, 'Ludicious awards', [
      GAME,
    ]),
  )
  on(fixed(2026, 3, 20), (d) =>
    earn(
      d,
      PRIZES,
      1000,
      'Illustration competition, jury prize',
      'Bilderbuch Festival',
    ),
  )
  on(fixed(2026, 9, 4), (d) =>
    earn(d, PRIZES, 300, 'Poster competition, audience prize', 'Fumetto'),
  )
  const CLIENTS = [
    'Verlag Seeland',
    'Brasserie du Lac',
    'Kinderbuch AG',
    'Tourisme Jura',
    'Festival Ouest',
    'Studio Nebel',
  ]
  for (
    let day = START.startOf('day').plus({ days: 30 });
    day < NOW.startOf('day');
    day = day.plus({ days: rng.int(35, 110) })
  ) {
    on(day, (d) =>
      earn(
        d,
        INVOICES,
        chf(400, 2600, 50),
        rng.choice(['Illustrations', 'Poster', 'Book cover', 'Event visuals']),
        rng.choice(CLIENTS),
      ),
    )
  }

  // merch production
  for (const [y, m, d, value, what] of [
    [2024, 4, 8, 240, 'Stickers, 1000'],
    [2024, 5, 22, 1180, 'T-shirts, 80'],
    [2024, 10, 2, 620, 'Enamel pins, 300'],
    [2025, 1, 10, 260, 'Stickers, 1000'],
    [2025, 6, 3, 380, 'Art prints, 200'],
    [2025, 9, 15, 1320, 'T-shirts and tote bags'],
    [2025, 11, 7, 275, 'Stickers, 1000'],
    [2026, 4, 22, 410, 'Art prints, 200'],
    [2026, 7, 1, 290, 'Stickers, 1000'],
    [2026, 10, 12, 1450, 'Hoodies, 50'],
  ] as const) {
    on(fixed(y, m, d), (day) =>
      pay(day, PRODUCTION, value, what, 'Merchworks', ['Merch']),
    )
  }

  // conventions: the booth is paid ahead, the partners travel there, sell for a few days and bring the cash back
  const convention = (name: string, first: Time, days: number) => {
    const labels = ['Conventions']
    on(first.minus({ days: 60 }), (d) =>
      pay(d, BOOTHS, chf(250, 600, 10), `Booth ${first.year}`, name, labels),
    )
    on(first.minus({ days: 1 }), (d) =>
      w.transfer(BANK, CASH, 200, at(d, 17), 'change for the cash box'),
    )
    on(first.minus({ days: 1 }), (d) =>
      pay(d, C('Business trips'), chf(60, 160), 'Train tickets', 'SBB', labels),
    )
    if (days > 2) {
      on(first, (d) =>
        pay(
          d,
          C('Business trips'),
          chf(220, 420, 10),
          `Hotel, ${days - 1} nights`,
          null,
          labels,
        ),
      )
    }
    for (let i = 0; i < days; i++) {
      on(first.plus({ days: i }), (d) => {
        const sales = rng.int(3, 6)
        for (let sale = 0; sale < sales; sale++) {
          const what = rng.choice([
            'Stickers and pins',
            'Prints',
            'T-shirts',
            d >= BOOK_RELEASE ? 'Art book' : 'Prints',
            'Mixed',
          ])
          w.add(CASH, SALE, chf(25, 260), at(d, rng.int(10, 18)), {
            description: what,
            labels,
          })
        }
      })
    }
    on(first.plus({ days: days + 2 }), (d) =>
      w.transfer(
        CASH,
        BANK,
        round2(w.balance(CASH, d) - 50),
        at(d, 12),
        'cash deposit',
      ),
    )
  }
  for (const [name, y, m, d, days] of [
    ['Lausanne comic con', 2024, 4, 19, 3],
    ['Zurich game fair', 2024, 9, 13, 2],
    ['Geneva art market', 2024, 12, 7, 2],
    ['Lausanne comic con', 2025, 4, 18, 3],
    ['Zurich game fair', 2025, 9, 12, 3],
    ['Geneva art market', 2025, 12, 6, 2],
    ['Lausanne comic con', 2026, 4, 17, 3],
    ['Zurich game fair', 2026, 9, 11, 3],
  ] as const) {
    convention(name, fixed(y, m, d), days)
  }

  // a partner pays for the studio out of their own pocket, so the studio owes them until it pays them back
  const vanDay = fixed(2025, 9, 11)
  const VAN = w.newDebt(
    'Sasha',
    'Paid the van rental for the Zurich game fair',
    at(vanDay, 9, 30),
    true,
  )
  on(vanDay, (d) =>
    w.add(BANK, C('Vehicle'), -186.4, at(d, 9, 30), {
      description: "Van rental, on Sasha's card",
      payee: 'Mobility',
      labels: ['Conventions'],
      shares: [[VAN, 186.4]],
    }),
  )
  on(fixed(2025, 9, 25), (d) =>
    w.add(BANK, w.byKey.debts_paid!, -186.4, at(d, 18, 4), {
      description: 'Paid back',
      payee: 'Sasha',
      extra: { debtId: VAN },
    }),
  )

  // --- webshop ----------------------------------------------------------------
  const PRODUCTS: [string, number, number][] = [
    ['Sticker sheet', 6, 5],
    ['Art print A4', 22, 3],
    ['Enamel pin', 12, 3],
    ['T-shirt', 32, 2],
    ['Tote bag', 24, 1],
  ]
  let order = 1001
  for (
    let day = START.startOf('day');
    day <= NOW.startOf('day');
    day = day.plus({ days: 1 })
  ) {
    for (const fn of events.get(day.toISODate()!) ?? []) {
      fn(day)
    }
    const catalogue =
      day >= BOOK_RELEASE
        ? [...PRODUCTS, ['Art book', 45, 4] as [string, number, number]]
        : PRODUCTS
    const busy = day.month === 11 || day.month === 12 ? 1.6 : 1
    let orders = 0
    for (let i = 0; i < 4; i++) {
      if (rng.random() < 0.13 * busy) {
        orders++
      }
    }
    for (let i = 0; i < orders; i++) {
      const items = rng.choices(
        catalogue,
        catalogue.map((p) => p[2]),
        rng.choice([1, 1, 1, 2, 2, 3]),
      )
      const total = items.reduce((sum, p) => sum + p[1], 0) + 7
      const names = [...new Set(items.map((p) => p[0]))].sort().join(', ')
      const labels = items.some((p) => p[0] === 'Art book')
        ? ['Art book']
        : ['Merch']
      w.add(SHOP, SALE, total, at(day, rng.int(7, 23)), {
        description: `Order #${order}, ${names}`,
        labels,
      })
      order++
    }
    // the webshop pays out on Mondays, keeping its fees
    if (day.weekday === 1) {
      const held = round2(w.balance(SHOP, day, at(day, 6, 0)))
      if (held > 0) {
        const fee = round2(held * 0.029 + 0.3)
        w.add(SHOP, C('Charges, Fees'), -fee, at(day, 6, 5), {
          description: 'Payment fees',
          payee: 'Shopkeep',
        })
        w.transfer(
          SHOP,
          BANK,
          round2(held - fee),
          at(day, 6, 10),
          'Webshop payout',
        )
      }
    }
    // postage for the week's orders
    if (day.weekday === 4 && day > START.startOf('day').plus({ days: 7 })) {
      w.add(BANK, C('Postal services'), -chf(25, 70), at(day, 16), {
        description: 'Webshop parcels',
        payee: 'La Poste',
      })
    }
    // game payouts come on the 25th, for the month before last
    if (day.day === 25) {
      const month = day.startOf('month').minus({ days: 40 }).startOf('month')
      const sales = gameSales(month)
      if (sales) {
        w.add(BANK, SALE, sales, at(day, 9), {
          description: `Payout for ${month.toFormat('LLLL yyyy', { locale: 'en' })}`,
          payee: 'Steam',
          labels: [GAME],
        })
      }
    }
    // the partners pay themselves at the end of each quarter, when the bank account allows it
    if ([3, 6, 9, 12].includes(day.month) && day.day === 28) {
      const spare = w.balance(BANK, day) - 5000
      if (spare > 1000) {
        const each = Math.min(4000, Math.floor(spare / 2 / 250) * 250)
        for (const partner of PARTNERS) {
          w.add(BANK, SALARY, -each, at(day, 18), {
            description: `Salary Q${Math.floor((day.month - 1) / 3) + 1}`,
            payee: partner,
          })
        }
      }
    }
  }

  // --- budgets ----------------------------------------------------------------
  // added after everything else, so they draw no random number the history above depends on
  // the crowdfunding goal. The campaign raised more
  const campaign = fixed(2024, 9, 15)
  w.addBudget('Art book campaign', campaign, null, [[campaign, 15000]], {
    end: fixed(2024, 11, 1),
    category: SALE,
    labels: ['Art book'],
    income: true,
    created: at(fixed(2024, 8, 28), 21),
  })
  const MONTHLY = fixed(2024, 4, 1).startOf('month')
  const YEARLY = w.day(fixed(2025, 1, 1).year, 1, 1)
  const merch = { labels: ['Merch'], income: true }
  w.addBudget(
    null,
    MONTHLY,
    'FREQ=MONTHLY',
    w.yearlyAmounts(MONTHLY, 1, 50, merch),
    merch,
  )
  w.addBudget(null, MONTHLY, 'FREQ=MONTHLY', [[MONTHLY, 110]], {
    category: C('Software, apps, games'),
  })
  const conventions = { labels: ['Conventions'] }
  w.addBudget(
    null,
    YEARLY,
    'FREQ=YEARLY',
    w.yearlyAmounts(YEARLY, 12, 100, conventions),
    conventions,
  )
  // the console port gets a label of its own. The first milestone is paid, and the second one is planned
  const PORT = fixed(2026, 2, 1)
  w.addLabel('Console port', at(PORT, 10))
  for (const r of w.records) {
    if (r.description === 'Port to consoles, first milestone') {
      w.recordLabels.push({
        id: w.uid(),
        recordId: r.id,
        labelId: w.label('Console port'),
      })
    }
  }
  w.plan(
    'Port to consoles, second milestone',
    BANK,
    FREELANCERS,
    -1800,
    fixed(2027, 1, 20),
    null,
    {
      payee: 'Brightforge',
      labels: ['Console port', GAME],
    },
  )
  w.addBudget(null, PORT, null, [[PORT, 4500]], {
    end: fixed(2027, 7, 1),
    labels: ['Console port'],
    created: at(PORT, 10, 5),
  })

  return w.build('Studio Lanterna')
}
