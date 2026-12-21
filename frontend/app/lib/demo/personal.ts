import { DateTime } from 'luxon'
import type { WalletExport } from '../import/one.naito.wallet'
import { WalletBuilder, ZONE, round2, type Time } from './builder'

/**
 * Options of a generated wallet. The history runs from `start` to `end`
 */
export interface DemoOptions {
  start?: Time
  end: Time
  /**
   * Cuts the file to what the wallet held on that day. Its history is the same as the file made without it, so scripts/bank-csv.py can write the following days from that file
   */
  exportAt?: Time
  /**
   * Multiplies every amount earned, salary and side jobs alike
   */
  income?: number
  /**
   * Below 1 makes discretionary spending (eating out, bars, shopping, culture) less frequent and grocery baskets slightly smaller, never cheaper. Fixed bills and one-off events stay
   */
  expenses?: number
}

// value of one euro in CHF
const EUR_RATE = 0.93

/**
 * An anonymised personal wallet: a student working part time in a flatshare, with side jobs, trips, debts with friends, planned payments and budgets
 *
 * Planned payments and yearly events repeat over every year in range. One-off events move with the end of the history, see `WalletBuilder.fixed`, and are left out when they fall before the start. Paypal is in EUR, so a transfer to it from a CHF account converts at `EUR_RATE`. Budgets come last: monthly ones on food, groceries, coffee and side jobs, yearly ones on clothes and presents, and one per trip. Their amounts come from what the records came to each year
 */
export function personalWallet(options: DemoOptions): WalletExport {
  const income = options.income ?? 1
  // how often discretionary spending happens, and how much of a necessity is bought
  const WANTS = options.expenses ?? 1
  const NEEDS = 1 - (1 - WANTS) * 0.25

  const w = new WalletBuilder({
    start: options.start ?? options.end.minus({ years: 2 }),
    end: options.end,
    exportAt: options.exportAt,
    anchor: DateTime.fromObject(
      { year: 2026, month: 11, day: 16 },
      { zone: ZONE },
    ),
    seed: 20261116,
    template: 'personal',
  })
  const { rng, start: START, now: NOW, records } = w
  const C = (name: string) => w.category(name)
  const fixed = w.fixed.bind(w)
  const at = w.at.bind(w)
  const chf = w.chf.bind(w)
  const TRANSFER = w.byKey.transfers!
  const ADJUST = w.byKey.adjustments!
  const PAID = w.byKey.debts_paid!
  const RECEIVED = w.byKey.debts_received!

  const earn = (value: number) =>
    round2(Math.round((value * income) / 0.05) * 0.05)

  const CASH = w.addAccount('Cash', START)
  const PF = w.addAccount('PostFinance', START.plus({ minutes: 1 }))
  const PP = w.addAccount('Paypal', START.plus({ minutes: 2 }), {
    currency: 'EUR',
    rate: EUR_RATE,
  })
  for (const name of [
    'Side jobs',
    'Holidays',
    'Gaming PC',
    'Festival',
    'Moving',
  ]) {
    w.addLabel(name, START.plus({ minutes: 3 }))
  }

  // --- planned payments -------------------------------------------------------
  // a payee is set only where the user could have picked another one. Taxes, Serafe or the half-fare travelcard can only go to one place

  /**
   * One plan per calendar year, as when a price changes each January. The last one stays open. Under three months left in the first year join the next year's plan
   */
  const yearlyPlans = (
    description: string,
    category: string,
    latest: number,
    rise: number,
    month: number,
    day: number,
    monthsLeft: number,
    payee?: string,
  ) => {
    let carried = 0
    for (const y of w.years) {
      const onDay = w.day(y, month, day)
      const first = w.firstAfterStart(day)
      let start = onDay > first ? onDay : first
      const lastMonth = month + monthsLeft - 1
      if (start.year !== y || start.month > lastMonth) {
        continue
      }
      let count = lastMonth - start.month + 1
      if (y === START.year && count < 3 && y < NOW.year) {
        carried = count
        continue
      }
      if (carried) {
        start = first
        count += carried
        carried = 0
      }
      const value = -round2(
        Math.round(latest / rise ** (NOW.year - y) / 0.05) * 0.05,
      )
      const rule =
        y === NOW.year && monthsLeft === 12
          ? 'FREQ=MONTHLY'
          : `FREQ=MONTHLY;COUNT=${count}`
      w.plan(
        y === NOW.year ? description : `${description} ${y}`,
        PF,
        C(category),
        value,
        start,
        rule,
        { payee },
      )
    }
  }

  const salary = (d: Time) => earn(2432.1 / 1.02 ** (NOW.year - d.year))
  w.plan(
    'Room rent',
    PF,
    C('Rent'),
    -820,
    w.firstAfterStart(1),
    'FREQ=MONTHLY',
    { payee: 'Immo Lindenweg AG' },
  )
  yearlyPlans(
    'Basic health insurance',
    'Insurances',
    361.75,
    1.069,
    1,
    1,
    12,
    'Helvetia Care',
  )
  // the flatmate owes me half of the fibre and pays it back a few days after each bill
  const FIBRE_START = w.firstAfterStart(28)
  const NOAH = w.newDebt(
    'Noah',
    'Half of the home fibre',
    at(FIBRE_START, 12, 0),
  )
  w.plan('Home fibre', PF, C('Internet'), -49.9, FIBRE_START, 'FREQ=MONTHLY', {
    payee: 'Swisscom',
    auto: true,
    shares: [[NOAH, -49.9]],
  })
  for (const bill of w.occurrences(at(FIBRE_START, 12, 0), 'FREQ=MONTHLY')) {
    const payback = at(bill.plus({ days: rng.int(1, 6) }), 20)
    if (payback <= NOW) {
      w.add(PF, RECEIVED, 49.9, payback, {
        description: 'Fibre',
        payee: 'Noah',
        extra: { debtId: NOAH },
      })
    }
  }
  w.plan(
    'Phone plan',
    PF,
    C('Phone, cell phone'),
    -29.95,
    w.firstAfterStart(20),
    'FREQ=MONTHLY',
    {
      payee: 'Salt',
      auto: true,
    },
  )
  w.plan(
    'Account package',
    PF,
    C('Charges, Fees'),
    -5,
    w.firstAfterStart(28),
    'FREQ=MONTHLY',
    { auto: true },
  )
  w.plan(
    'Spotify',
    PP,
    C('Books, audio, subscriptions'),
    -12.95,
    w.firstAfterStart(3),
    'FREQ=MONTHLY',
    {
      payee: 'Spotify',
      auto: true,
    },
  )
  w.plan(
    'Gym membership',
    PF,
    C('Active sport, fitness'),
    -69,
    w.firstAfterStart(5),
    'FREQ=MONTHLY',
    {
      payee: 'Fitpoint',
      skip: new Set([
        ...w.years.map((y) => `${y}-08`),
        ...w.years.filter((y) => y % 2).map((y) => `${y}-07`),
      ]),
    },
  )
  yearlyPlans('Tax installment', 'Taxes', 130, 1.13, 2, 10, 10)
  w.plan(
    'Radio and TV fee',
    PF,
    C('TV, streaming'),
    -335,
    w.firstAfterStart(14, 2),
    'FREQ=YEARLY',
  )
  w.plan(
    'Household contents and liability',
    PF,
    C('Property insurance'),
    -184.6,
    w.firstAfterStart(1, 3),
    'FREQ=YEARLY',
    {
      payee: 'La Mobilière',
    },
  )
  w.plan(
    'Half-fare travelcard',
    PF,
    C('Public transport'),
    -190,
    w.firstAfterStart(8, 4),
    'FREQ=YEARLY',
  )
  w.plan(
    'Salary 60%',
    PF,
    C('Wage, invoices'),
    salary(NOW),
    w.firstAfterStart(25),
    'FREQ=MONTHLY',
    {
      payee: 'Bergmann Books AG',
      auto: true,
      amounts: salary,
    },
  )
  w.plan(
    '13th salary',
    PF,
    C('Wage, invoices'),
    salary(NOW),
    w.firstAfterStart(20, 12),
    'FREQ=YEARLY',
    {
      payee: 'Bergmann Books AG',
      auto: true,
      amounts: salary,
    },
  )
  w.plan(
    `Final tax bill ${NOW.year - 1}`,
    PF,
    C('Taxes'),
    -412.8,
    w.day(NOW.year, 12, 15),
    null,
  )
  w.plan(
    'Check-up and filling',
    PF,
    C('Health care, doctor'),
    -286.5,
    NOW.plus({ days: 16 }),
    null,
    {
      payee: 'Dr. Keller dental practice',
    },
  )

  // --- opening balances -------------------------------------------------------
  w.add(CASH, ADJUST, 85.4, START, { description: 'Opening balance' })
  w.add(PF, ADJUST, 3412.65, START.plus({ minutes: 1 }), {
    description: 'Opening balance',
  })
  w.add(PP, ADJUST, 23.1, START.plus({ minutes: 2 }), {
    description: 'Opening balance',
  })

  // --- lending to help out ----------------------------------------------------
  w.debt('Jonas', 'Lent for his rent', true, [
    [PF, at(fixed(2025, 3, 2), 19, 12), -400, 'Lent money for rent'],
    [PF, at(fixed(2025, 3, 28), 18, 40), 150, 'First payback'],
    [PF, at(fixed(2025, 4, 27), 9, 5), 150, null],
    [CASH, at(fixed(2025, 5, 30), 22, 10), 100, 'Rest in cash'],
  ])
  w.debt('Chloé', 'Concert ticket', true, [
    [PF, at(fixed(2025, 6, 4), 20, 15), -69, 'Bought her ticket'],
    [PF, at(fixed(2025, 6, 21), 23, 2), 69, 'TWINT'],
  ])
  w.debt('Sam', 'Flight to Lisbon', true, [
    [PP, at(fixed(2025, 7, 1), 21, 30), -184.6, null],
    [PF, at(fixed(2025, 7, 25), 12, 3), round2(184.6 * EUR_RATE), null],
  ])
  w.debt('Leo', 'Help with car repair', false, [
    [PF, at(fixed(2026, 9, 14), 17, 48), -300, null],
    [PF, at(fixed(2026, 10, 30), 18, 20), 100, 'First payback'],
  ])
  w.debt('Mia', 'Festival pass', false, [
    [
      PF,
      at(fixed(2026, 6, 2), 13, 0),
      120,
      'She lent me the money for the pass',
    ],
    [PF, at(fixed(2026, 7, 26), 10, 30), -60, 'Half of it'],
  ])

  // --- events -----------------------------------------------------------------
  const E = (
    account: string,
    category: string,
    value: number,
    time: Time,
    description: string | null,
    payee: string | null = null,
    labels: readonly string[] = [],
  ) => w.spend(account, C(category), value, time, description, payee, labels)
  const on = (day: Time, hour: number, minute: number) =>
    day.set({ hour, minute })
  // every year
  for (const y of w.years) {
    E(
      CASH,
      'Gifts',
      150,
      on(w.day(y, 12, 24), 19, 30),
      'Christmas money',
      'Grandparents',
    )
    ;['Mum', 'Brother', 'Mia', 'Sam'].forEach((who, i) => {
      E(
        i % 2 ? PF : PP,
        'Charity, gifts',
        -chf(25, 70),
        on(w.day(y, 12, 10 + i * 3), 20, 15),
        rng.choice([
          `Christmas present for ${who}`,
          `Present ${who}`,
          'Christmas present',
        ]),
      )
    })
    E(
      CASH,
      'Gifts',
      100,
      on(w.day(y, 4, 17), 18, 0),
      'Birthday money',
      'Grandma',
    )
    E(
      PF,
      'Life events',
      -chf(80, 140),
      on(w.day(y, 4, 19), 22, 30),
      'Birthday drinks round',
    )
    E(
      PF,
      'Charity, gifts',
      -chf(30, 60),
      on(w.day(y, 9, 8), 18, 10),
      "Present for Jonas' birthday",
    )
    E(
      PF,
      'Culture, sport events',
      -239,
      on(w.day(y, 2, 20), 12, 0),
      'Festival pass',
      'Paléo',
      ['Festival'],
    )
    for (const [d, v, desc] of [
      [22, -46.5, 'Food and drinks'],
      [23, -58.2, null],
      [24, -39.8, 'Food and drinks'],
      [25, -22, 'Merch'],
    ] as const) {
      E(
        d % 2 ? CASH : PF,
        desc !== 'Merch' ? 'Bar, cafe' : 'Clothes, shoes',
        v,
        on(w.day(y, 7, d), 22, 0),
        desc,
        null,
        ['Festival'],
      )
    }
    const ski = w.day(y, 1, 11).plus({ days: 28 * (y % 2) })
    E(PF, 'Active sport, fitness', -62, on(ski, 8, 45), 'Ski day pass')
    E(PF, 'Rentals', -45, on(ski, 9, 0), 'Ski rental')
  }
  // once
  E(
    PF,
    'Refunds (tax, purchase)',
    214.35,
    on(fixed(2025, 6, 18), 10, 0),
    'Doctor bills refund',
    'Helvetia Care',
  )
  E(
    PF,
    'Refunds (tax, purchase)',
    64.9,
    on(fixed(2026, 2, 3), 15, 0),
    'Returned headphones',
    'Digitec',
  )
  E(
    PF,
    'Health care, doctor',
    -186.2,
    on(fixed(2025, 5, 22), 10, 30),
    'GP visit and blood test',
    'Health centre',
  )
  E(
    PF,
    'Health care, doctor',
    -94.35,
    on(fixed(2026, 3, 9), 9, 15),
    'Physiotherapy',
    'Physio Plus',
  )
  E(
    PF,
    'Education, development',
    -290,
    on(fixed(2025, 9, 15), 19, 0),
    'Evening course in photo editing',
    'Migros Klubschule',
    ['Side jobs'],
  )
  E(
    PP,
    'Electronics, accessories',
    -489,
    on(fixed(2025, 10, 4), 21, 40),
    'Second-hand camera body',
    'Ricardo',
    ['Side jobs'],
  )
  // gaming PC, built over a few months
  for (const [m, d, part, v] of [
    [1, 18, 'Graphics card', -549],
    [1, 25, 'CPU and motherboard', -389.9],
    [2, 8, 'RAM 32 GB', -94.9],
    [2, 8, 'Power supply', -109],
    [2, 15, 'Case and fans', -126.5],
    [2, 22, 'NVMe SSD 2 TB', -139],
  ] as const) {
    E(
      PF,
      'Electronics, accessories',
      v,
      on(fixed(2025, m, d), 20, 5),
      part,
      'Digitec',
      ['Gaming PC'],
    )
  }
  E(PP, 'Sale', 180, on(fixed(2025, 3, 2), 14, 0), 'Old laptop', 'Ricardo', [
    'Gaming PC',
  ])
  // a summer in Lisbon
  for (const [cat, acc, v, d, h, desc, payee] of [
    [
      'Holiday, trips, hotels',
      PF,
      -312,
      14,
      23,
      'Hostel 6 nights',
      'Hostelworld',
    ],
    ['Restaurant, fast-food', PF, -38.6, 15, 20, 'Dinner in Alfama', null],
    ['Restaurant, fast-food', PF, -24.1, 16, 13, null, 'Pastéis de Belém'],
    ['Bar, cafe', CASH, -31.5, 16, 23, 'Drinks in Bairro Alto', null],
    ['Long distance', PF, -18.4, 17, 10, 'Train to Sintra', null],
    ['Culture, sport events', PF, -14, 17, 13, 'Pena Palace', null],
    ['Restaurant, fast-food', PF, -42.8, 18, 21, 'Seafood dinner', null],
    ['Holiday, trips, hotels', PF, -36, 19, 15, 'Surf lesson', null],
    ['Clothes, shoes', PF, -29.9, 19, 17, 'T-shirt', null],
  ] as const) {
    E(acc, cat, v, on(fixed(2025, 7, d), h, 30), desc, payee, ['Holidays'])
  }
  E(
    PP,
    'Long distance',
    -184.6,
    on(fixed(2025, 7, 1), 21, 25),
    'Flights to Lisbon',
    'easyJet',
    ['Holidays'],
  )
  // the next summer, a road trip in Italy. I booked the car and the flat for Sam and me, and Sam paid me back later
  const ROAD_TRIP = w.newDebt(
    'Sam',
    'Road trip in Italy',
    at(fixed(2026, 8, 8), 19, 10),
  )
  for (const [cat, acc, v, d, desc] of [
    ['Rentals', PF, -96, 8, 'Car rental'],
    ['Fuel, electricity', PF, -48.7, 8, null],
    ['Holiday, trips, hotels', PP, -268, 9, 'Airbnb in Liguria'],
    ['Restaurant, fast-food', PF, -34.5, 9, 'Trattoria'],
    ['Groceries', PF, -41.2, 10, null],
    ['Restaurant, fast-food', PF, -27.8, 11, 'Pizza by the sea'],
    ['Parking', CASH, -12, 11, 'Portofino'],
    ['Fuel, electricity', PF, -52.3, 12, null],
    ['Restaurant, fast-food', PF, -45, 12, 'Last dinner'],
  ] as const) {
    const time = on(fixed(2026, 8, d), 19, 10)
    if (desc === 'Car rental' || desc === 'Airbnb in Liguria') {
      w.add(acc, C(cat), v, time, {
        description: desc,
        labels: ['Holidays'],
        shares: [[ROAD_TRIP, v]],
      })
    } else {
      E(acc, cat, v, time, desc, null, ['Holidays'])
    }
  }
  w.add(
    PF,
    RECEIVED,
    round2(96 + 268 * EUR_RATE),
    at(fixed(2026, 8, 19), 21, 5),
    {
      description: 'Car and flat',
      payee: 'Sam',
      extra: { debtId: ROAD_TRIP },
    },
  )
  w.closeDebt(ROAD_TRIP)
  // moved to a bigger room in the same flatshare
  E(
    PF,
    'Home, garden',
    -342.85,
    on(fixed(2026, 4, 4), 15, 20),
    'Bed frame, mattress and shelves',
    'IKEA',
    ['Moving'],
  )
  E(PF, 'Rentals', -89, on(fixed(2026, 4, 4), 9, 0), 'Van', 'Mobility', [
    'Moving',
  ])
  E(
    PF,
    'Restaurant, fast-food',
    -64,
    on(fixed(2026, 4, 4), 19, 40),
    'Pizzas for the friends who helped',
    null,
    ['Moving'],
  )
  w.add(CASH, ADJUST, -7.35, on(fixed(2025, 11, 2), 12, 0), {
    description: 'Cash recount',
  })

  // --- day-to-day -------------------------------------------------------------
  const GROCERS = ['Coop', 'Migros', 'Denner', 'Lidl', 'Aldi', 'Migros', 'Coop']
  const GROCERY_DETAILS = [
    'BBQ supplies',
    'Snacks for game night',
    'Cleaning products',
    'Raclette cheese',
    'Drinks for the party',
    'Big shop',
  ]
  // payee, description, lowest and highest price. Either the payee or the description may be missing
  const FOOD = [
    [null, 'Kebab', 13, 17],
    ['Pizzeria Da Gino', null, 22, 34],
    ["McDonald's", null, 11, 19],
    [null, 'Thai takeaway', 17, 24],
    [null, 'Sushi with colleagues', 28, 45],
    ['Holy Cow', 'Burger', 21, 31],
    [null, 'Canteen', 11, 15],
    ['Pizzeria Da Gino', 'Pizza with Sam', 22, 34],
  ] as const
  const BARS = [
    [null, 'Coffee', 4.5, 7],
    [null, 'Beers after work', 14, 32],
    ['Café du Pont', null, 18, 45],
    ['Starbucks', 'Coffee and croissant', 6.5, 9.5],
  ] as const
  // friend and debt id of the food and drinks tabs still open
  let tabs: [string, string][] = []
  for (
    let day = START.startOf('day').plus({ days: 1 });
    day <= NOW.startOf('day');
    day = day.plus({ days: 1 })
  ) {
    const wd = day.weekday - 1
    const month = day.month
    const summer = [6, 7, 8].includes(month)

    // groceries, a few times a week
    if (rng.random() < (wd < 5 ? 0.45 : 0.6)) {
      const acc = rng.random() < 0.18 ? CASH : PF
      if (rng.random() < 0.12) {
        w.spend(
          acc,
          C('Groceries'),
          -chf(40 * NEEDS, 95 * NEEDS),
          at(day),
          rng.choice(GROCERY_DETAILS),
          rng.choice(GROCERS),
        )
      } else {
        const payee = rng.random() < 0.93 ? rng.choice(GROCERS) : null
        const value =
          rng.random() < 0.7
            ? -chf(6 * NEEDS, 38 * NEEDS)
            : -chf(40 * NEEDS, 95 * NEEDS)
        w.spend(
          acc,
          C('Groceries'),
          value,
          at(day),
          payee ? null : 'Groceries',
          payee,
        )
      }
    }
    // bakery on weekends
    if (wd >= 5 && rng.random() < 0.3) {
      const value = -chf(3.2 * NEEDS, 9.8 * NEEDS)
      const time = at(day, 9)
      const description = rng.random() < 0.6 ? 'Bakery' : null
      w.spend(
        CASH,
        C('Groceries'),
        value,
        time,
        description,
        rng.random() < 0.5 ? 'Bäckerei Moser' : null,
      )
    }
    // eating out
    if (rng.random() < (wd < 4 ? 0.12 : 0.3) * WANTS) {
      const [payee, desc, lo, hi] = rng.choice(FOOD)
      const acc = rng.random() < 0.7 ? PF : CASH
      w.spend(
        acc,
        C('Restaurant, fast-food'),
        -chf(lo, hi),
        at(day, rng.choice([12, 12, 19, 20])),
        desc,
        payee,
      )
    }
    if (rng.random() < (wd < 4 ? 0.1 : 0.28) * WANTS) {
      const [payee, desc, lo, hi] = rng.choice(BARS)
      const acc = rng.random() < 0.5 ? CASH : PF
      w.spend(
        acc,
        C('Bar, cafe'),
        -chf(lo, hi),
        at(day, rng.choice([10, 17, 21, 22])),
        desc,
        payee,
      )
    }
    // transport
    if (rng.random() < 0.07) {
      const [place, lo, hi] = rng.choice([
        ['Bern', 12.4, 25.6],
        ['Zurich', 23.2, 46.4],
        ['Bus day pass', 4.6, 9.2],
        ['Lausanne', 14.1, 28.2],
      ] as const)
      const value = -rng.choice([lo, hi])
      const time = at(day, rng.choice([7, 8, 17]))
      const description =
        rng.random() < 0.5 || place === 'Bus day pass'
          ? place
          : `Train to ${place}`
      w.spend(PF, C('Public transport'), value, time, description)
    }
    if (rng.random() < 0.02 * WANTS) {
      const value = -chf(18, 38)
      const time = at(day, rng.choice([1, 2, 3]))
      w.spend(
        PF,
        C('Taxi'),
        value,
        time,
        rng.random() < 0.5 ? 'Home' : null,
        'Uber',
      )
    }
    // online shopping on Paypal
    if (rng.random() < 0.045 * WANTS) {
      const [cat, payee, desc, lo, hi] = rng.choice([
        ['Clothes, shoes', 'Zalando', 'Jacket', 79, 149],
        ['Clothes, shoes', 'Zalando', 'Sneakers', 89, 139],
        ['Clothes, shoes', 'Zalando', 'T-shirts', 29, 59],
        ['Software, apps, games', 'Steam', null, 9.9, 59.9],
        ['Software, apps, games', 'Steam', 'Game on sale', 4.9, 19.9],
        ['Electronics, accessories', 'AliExpress', 'USB-C cables', 6, 18],
        ['Books, audio, subscriptions', 'Ex Libris', 'Books', 18, 42],
        ['Home, garden', 'IKEA', 'Lamp and storage boxes', 25, 89],
      ] as const)
      w.spend(
        PP,
        C(cat),
        -chf(lo, hi),
        at(day, rng.choice([21, 22, 23])),
        desc,
        payee,
      )
    }
    // shopping in town
    if (rng.random() < 0.03 * WANTS) {
      const [cat, payee, desc, lo, hi] = rng.choice([
        ['Clothes, shoes', 'H&M', null, 25, 85],
        ['Clothes, shoes', 'Decathlon', 'Running shoes', 59, 119],
        ['Stationery, tools', 'Manor', 'Notebooks and pens', 8, 24],
        ['Home, garden', 'Jumbo', 'Plants and pots', 15, 48],
        ['Wellness, beauty', null, 'Shampoo and skincare', 12, 38],
      ] as const)
      w.spend(
        PF,
        C(cat),
        -chf(lo, hi),
        at(day, rng.choice([14, 15, 16, 17])),
        desc,
        payee,
      )
    }
    // culture, hobbies
    if (rng.random() < 0.025 * WANTS) {
      const [cat, desc, lo, hi] = rng.choice([
        ['Culture, sport events', 'Concert', 39, 79],
        ['Culture, sport events', 'Cinema', 14, 19],
        ['Culture, sport events', 'Football match', 25, 35],
        ['Hobbies', 'Climbing gym', 22, 27],
        ['Hobbies', 'Film rolls and development', 18, 45],
      ] as const)
      const acc = rng.random() < 0.6 ? PF : CASH
      w.spend(
        acc,
        C(cat),
        -chf(lo, hi),
        at(day, rng.choice([14, 19, 20])),
        desc,
      )
    }
    // haircut every couple of months
    if (day.day === 12 && month % 2 === 0) {
      w.spend(
        CASH,
        C('Wellness, beauty'),
        -35,
        at(day, 10),
        'Haircut',
        'Salon Figaro',
      )
    }
    // pharmacy
    if (rng.random() < 0.012) {
      const value = -chf(12, 45)
      const time = at(day, 11)
      w.spend(
        PF,
        C('Health care, doctor'),
        value,
        time,
        rng.choice([null, 'Painkillers', 'Cold medicine', 'Plasters']),
        'Pharmacy',
      )
    }
    // ATM withdrawals and deposits
    const cash = w.balance(CASH, day)
    if (cash < 60 && rng.random() < 0.5) {
      const amount = rng.choice([100, 100, 150, 200])
      const time = at(day, rng.choice([11, 12, 17, 18]))
      w.transfer(PF, CASH, amount, time, rng.choice(['ATM', null]))
    } else if (cash > 450 && wd < 5 && rng.random() < 0.15) {
      const time = at(day, rng.choice([11, 12, 17]))
      w.transfer(
        CASH,
        PF,
        Math.round((cash - 120) / 10) * 10,
        time,
        rng.choice(['Cash deposit', null]),
      )
    }
    if (w.balance(PP, day) < 40 && rng.random() < 0.25) {
      w.transfer(PF, PP, rng.choice([50, 100, 100, 150]), at(day, 20))
    }

    // side incomes
    if (
      (wd === 1 || wd === 3) &&
      rng.random() < 0.38 &&
      month !== 7 &&
      month !== 8
    ) {
      const hours = rng.choice([1, 1.5, 2])
      const value = earn(30 * hours)
      const time = at(day, 18, 30)
      const description = rng.choice([`Maths tutoring ${hours}h`, 'Tutoring'])
      w.spend(
        CASH,
        C('Wage, invoices'),
        value,
        time,
        description,
        rng.choice(['Lena', 'Noé', 'Elias']),
        ['Side jobs'],
      )
    }
    if (summer && wd === 0 && rng.random() < 0.6) {
      const value = earn(chf(220, 560, 1))
      w.spend(
        PF,
        C('Wage, invoices'),
        value,
        at(day, 9),
        'Bar shifts',
        'Eventcrew GmbH',
        ['Side jobs'],
      )
    }
    if (rng.random() < 0.012) {
      const acc = rng.random() < 0.5 ? PP : PF
      const value = earn(rng.choice([150, 180, 250, 300, 380]))
      const time = at(day, 19)
      const description = rng.choice([
        'Wedding photos',
        'Portrait shoot',
        'Product photos',
        'Event photos',
      ])
      w.spend(
        acc,
        C('Wage, invoices'),
        value,
        time,
        description,
        rng.choice(['M. Rossi', 'Studio Nord', 'A. Meier', 'Café Central']),
        ['Side jobs'],
      )
    }
    if (rng.random() < 0.01) {
      const value = chf(15, 120, 5)
      const time = at(day, 20)
      const description = rng.choice([
        'Old headphones',
        'Jacket',
        'Board games',
        'Camera lens',
        'Desk chair',
      ])
      w.spend(PP, C('Sale'), value, time, description, 'Ricardo')
    }

    // food and drinks with friends on credit: either the friend paid my half, or I paid theirs
    if (rng.random() < 0.02 * WANTS) {
      const friend = rng.choice(['Mia', 'Sam', 'Jonas', 'Chloé'])
      let tab = tabs.find((t) => t[0] === friend)
      if (!tab) {
        tab = [friend, w.newDebt(friend, 'Food and drinks', at(day, 21))]
        tabs.push(tab)
      }
      const half = chf(12, 38)
      if (rng.random() < 0.55) {
        const [desc, cat] = rng.choice([
          ['Pizza', 'Restaurant, fast-food'],
          ['Drinks', 'Bar, cafe'],
          ['Burger', 'Restaurant, fast-food'],
          ['Round of beers', 'Bar, cafe'],
          [null, 'Bar, cafe'],
        ] as const)
        w.add(CASH, C(cat), -half, at(day, 21), {
          description: desc,
          shares: [[tab[1], half]],
        })
      } else {
        const [desc, cat] = rng.choice([
          ['Dinner', 'Restaurant, fast-food'],
          ['Drinks', 'Bar, cafe'],
          ['Kebabs', 'Restaurant, fast-food'],
          [null, 'Restaurant, fast-food'],
        ] as const)
        w.add(PF, C(cat), -half, at(day, 21), {
          description: desc,
          shares: [[tab[1], -half]],
        })
      }
    }
    // tabs settled after Christmas, except the newest
    if (day.month === 12 && day.day === 28) {
      for (const [friend, debtId] of tabs.slice(0, -1)) {
        const owed = records
          .filter((r) => r.debtId === debtId)
          .reduce((sum, r) => sum + Number(r.value), 0)
        if (Math.abs(owed) >= 0.05) {
          w.add(PF, owed > 0 ? PAID : RECEIVED, -owed, at(day, 18), {
            description: 'Settled up',
            payee: friend,
            extra: { debtId },
          })
        }
        w.closeDebt(debtId)
      }
      tabs = tabs.slice(-1)
    }
  }

  // a trip still to come gets a label of its own. The flights are already paid
  const booked = NOW.startOf('day').minus({ days: 27 })
  const trip = NOW.startOf('day').plus({ days: 130 })
  w.addLabel('Japan', at(booked, 20, 30))
  w.add(PF, C('Long distance'), -1180, at(booked, 20, 45), {
    description: 'Flights to Tokyo',
    payee: 'Swiss',
    labels: ['Japan'],
  })

  // no account goes below zero: an ATM withdrawal or a Paypal top-up comes just before, and money from savings outside the wallet when PostFinance runs out
  records.sort((a, b) =>
    (a.datetime as string) < (b.datetime as string)
      ? -1
      : a.datetime === b.datetime
        ? 0
        : 1,
  )
  const running = new Map([
    [CASH, 0],
    [PP, 0],
    [PF, 0],
  ])
  for (const r of [...records]) {
    const acc = r.accountId as string
    running.set(acc, running.get(acc)! + Number(r.value))
    const time = DateTime.fromISO(r.datetime as string, { zone: ZONE }).minus({
      minutes: 3,
    })
    if (acc !== PF && running.get(acc)! < 0) {
      const amount = Math.max(100, Math.ceil(-running.get(acc)! / 50) * 50)
      running.set(
        acc,
        running.get(acc)! +
          w.transfer(PF, acc, amount, time, acc === CASH ? 'ATM' : null),
      )
      running.set(PF, running.get(PF)! - amount)
    }
    if (running.get(PF)! < 0) {
      // a few hundred more than missing, so the next bills don't need another one
      const amount = Math.ceil((-running.get(PF)! + 300) / 100) * 100
      w.add(PF, TRANSFER, amount, time.minus({ minutes: 2 }), {
        description: 'From savings',
      })
      running.set(PF, running.get(PF)! + amount)
    }
  }

  // --- budgets ----------------------------------------------------------------
  // added after everything else, so they draw no random number the history above depends on
  // the coffees move to a category of their own, for a budget that prefills the price of a coffee
  const COFFEE = w.addCategory(
    'Coffee',
    'Food, drinks',
    'material-symbols:coffee-outline-rounded',
  )
  for (const r of records) {
    if (
      r.description === 'Coffee' ||
      r.description === 'Coffee and croissant' ||
      r.payee === 'Starbucks'
    ) {
      r.categoryId = COFFEE
    }
  }
  const FIRST_MONTH = START.startOf('month').plus({ months: 1 })
  const FIRST_YEAR = w.day(START.year + 1, 1, 1)
  for (const [category, labels, step, isIncome] of [
    [C('Food, drinks'), [], 50, false],
    [C('Groceries'), [], 10, false],
    [COFFEE, [], 5, false],
    [null, ['Side jobs'], 50, true],
  ] as const) {
    const match = { category, labels, income: isIncome }
    w.addBudget(
      null,
      FIRST_MONTH,
      'FREQ=MONTHLY',
      w.yearlyAmounts(FIRST_MONTH, 1, step, match),
      {
        ...match,
        recordValue: category === COFFEE ? 4.5 : null,
      },
    )
  }
  const CLOTHES = C('Clothes, shoes')
  w.addBudget(
    null,
    FIRST_YEAR,
    'FREQ=YEARLY',
    w.yearlyAmounts(FIRST_YEAR, 12, 50, { category: CLOTHES }),
    { category: CLOTHES },
  )
  w.addBudget('Presents', FIRST_YEAR, 'FREQ=YEARLY', [[FIRST_YEAR, 250]], {
    category: C('Charity, gifts'),
    recordValue: 40,
  })
  // one budget per trip, over the trip's dates
  for (const [name, start, end, value] of [
    ['Lisbon', fixed(2025, 7, 1), fixed(2025, 7, 21), 650],
    ['Road trip in Italy', fixed(2026, 8, 1), fixed(2026, 8, 20), 900],
  ] as const) {
    if (START.startOf('day') <= start && end <= NOW.startOf('day')) {
      w.addBudget(name, start, null, [[start, value]], {
        end,
        labels: ['Holidays'],
        created: at(start.minus({ days: 40 }), 21),
      })
    }
  }
  // the trip still to come, with its hotel planned
  w.plan(
    'Ryokan in Kyoto',
    PF,
    C('Holiday, trips, hotels'),
    -640,
    NOW.plus({ days: 45 }),
    null,
    { labels: ['Japan'] },
  )
  w.addBudget(null, trip, null, [[trip, 3200]], {
    end: trip.plus({ days: 22 }),
    labels: ['Japan'],
    created: at(booked, 20, 40),
  })
  return w.build('Test wallet')
}
