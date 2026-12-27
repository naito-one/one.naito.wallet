import { describe, expect, it } from 'vitest'
import { categoryExample, payeeExample, payeeNameExample } from './examples'
import { analyseSheet, readSheets } from './sheet'

describe('the example of finding the payee', () => {
  it('shows a row that keeps a description once its payee is out, over an earlier row holding only a payee', async () => {
    const csv = [
      'Date,Text,Amount',
      '03.11.2026,Migros,-12.40',
      '04.11.2026,"Bonification Max Muster\nMax Muster\nBeispielgasse 34 77972 Mahlberg\nObjet du paiement: Website Donation",50.00',
    ].join('\n')
    const [sheet] = await readSheets(new TextEncoder().encode(csv), 'bank.csv')
    const layout = analyseSheet(sheet!)

    const example = payeeExample(sheet!, {
      ...layout,
      dateOrder: layout.dateOrder!,
      decimal: layout.decimal!,
      cleanText: true,
    })

    expect(example?.on).toMatchObject({
      payee: 'Max Muster',
      description: 'Website Donation',
    })
  })

  it('shows a row whose payee cell is empty in a file with a payee column', async () => {
    const csv = [
      'Date;Payee;Text;Amount',
      '01.11.2026;Coop;Weekly groceries;-84.35',
      '03.11.2026;;"Achat carte de débit 03.11.2026 12:41\nMIGROS M GENEVE";-35.45',
    ].join('\n')
    const [sheet] = await readSheets(new TextEncoder().encode(csv), 'bank.csv')
    const layout = analyseSheet(sheet!)

    const example = payeeExample(sheet!, {
      ...layout,
      dateOrder: layout.dateOrder!,
      decimal: layout.decimal!,
      cleanText: false,
    })

    expect(example?.off.payee).toBeNull()
    expect(example?.on.payee).toBeTruthy()
  })
})

describe('the example of using the payee names of the wallet', () => {
  const named = (payee: string | null) =>
    payee?.startsWith('MIGROS') ? 'Migros' : payee

  it('keeps its row while payees stay in the descriptions, where the option changes nothing', async () => {
    const csv = [
      'Date;Text;Amount',
      '01.11.2026;"Achat carte de débit 01.11.2026 09:12\nCOOP GENEVE";-12.40',
      '03.11.2026;"Achat carte de débit 03.11.2026 12:41\nMIGROS M GENEVE";-35.45',
    ].join('\n')
    const [sheet] = await readSheets(new TextEncoder().encode(csv), 'bank.csv')
    const layout = analyseSheet(sheet!)
    const settings = {
      ...layout,
      dateOrder: layout.dateOrder!,
      decimal: layout.decimal!,
    }

    const taken = payeeNameExample(
      sheet!,
      { ...settings, cleanText: true },
      named,
    )
    const left = payeeNameExample(
      sheet!,
      { ...settings, cleanText: false },
      named,
    )

    expect(taken?.on).toBe('Migros')
    expect(taken?.off).toMatch(/^MIGROS/)
    expect(left).toEqual({ on: null, off: null })
  })
})

describe('the example of picking categories automatically', () => {
  it('never shows a transfer, which goes under Transfers whatever the automatic categories say', async () => {
    const csv = [
      'account;category;currency;amount;type;date;transfer',
      'Main;Transfer, withdraw;CHF;100;Income;2026-12-20T21:54:02.000Z;true',
      'Food;Transfer, withdraw;CHF;100;Expense;2026-12-20T21:54:02.000Z;true',
    ].join('\n')
    const [sheet] = await readSheets(
      new TextEncoder().encode(csv),
      'wallet.csv',
    )
    const layout = analyseSheet(sheet!)

    const example = categoryExample(
      sheet!,
      {
        ...layout,
        dateOrder: layout.dateOrder!,
        decimal: layout.decimal!,
        cleanText: true,
      },
      () => 'income',
      'missing',
    )

    expect(example).toBeNull()
  })
})
