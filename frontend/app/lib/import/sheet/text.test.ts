import { describe, expect, it } from 'vitest'
import { cleanText } from './text'

describe('cleaning up bank text', () => {
  it.each([
    [
      'Achats carte de débit 02.11.2026 09:37 Migros M Dorigny Numéro de carte: 535222******1466',
      'Migros M Dorigny',
    ],
    ['Débit TWINT SBB Mobile 0400005069593876', 'SBB Mobile'],
    [
      'Débit TWINT Folklor Sàrl 1e68f6c2-9326-4c33-8477-1d7ac2b4b1b1 0400005076053646',
      'Folklor Sàrl',
    ],
    [
      'Crédit TWINT Muster, Anna, +41791234567 0400005030383536',
      'Muster, Anna',
    ],
    [
      'Achats carte de débit 20.10.2026 01:34 Patreon* Membership Numéro de carte: 535222******1466',
      'Patreon* Membership',
    ],
    [
      'Kartenzahlung 12.03.2026 Coop Pronto Bern Kartennummer: 4111********1111',
      'Coop Pronto Bern',
    ],
    [
      'Card purchase 2026-03-12 TESCO STORES 3021 Card no. 4111XXXXXXXX1111',
      'TESCO STORES 3021',
    ],
  ])('finds the payee in %j', (text, payee) => {
    expect(cleanText(text).payee).toBe(payee)
  })

  it('takes the payee from the second line when the first is a truncated copy of it', () => {
    const text =
      'Débit e-banking 150 - Caisse cantonale de compen\n150 - Caisse cantonale de compensation AVS\nRue du Marché 3\n2350 Saignelégier\nNuméro de référence: 000006007755000959102820113'
    expect(cleanText(text)).toEqual({
      payee: '150 - Caisse cantonale de compensation AVS',
      description: null,
    })
  })

  it('drops a repeated payee and the address lines after it', () => {
    const text =
      'Débit e-banking Helvetia Kranken AG\nHelvetia Kranken AG\nBahnhofstrasse 21\n6002 Luzern\nNuméro de référence: 000000349092730011171100815'
    expect(cleanText(text)).toEqual({
      payee: 'Helvetia Kranken AG',
      description: null,
    })
  })

  it('keeps a labelled payment purpose as the description', () => {
    const text =
      'Bonification Max Muster\nMax Muster\nBeispielgasse 34 77972 Mahlberg\nObjet du paiement: Website Donation'
    expect(cleanText(text)).toEqual({
      payee: 'Max Muster',
      description: 'Website Donation',
    })
  })

  it.each([
    [
      'Gutschrift Muster AG\nVerwendungszweck: Rechnung 2026-17',
      'Rechnung 2026-17',
    ],
    ['Payment from ACME Ltd\nReference: Invoice 42', 'Invoice 42'],
    ['Paiement Dupont SA\nCommunication: Loyer mars', 'Loyer mars'],
  ])('reads the purpose label of %j', (text, description) => {
    expect(cleanText(text).description).toBe(description)
  })

  it('keeps text that is only a payee', () => {
    expect(cleanText('Migros')).toEqual({ payee: 'Migros', description: null })
  })

  it('finds nothing in text made only of noise', () => {
    expect(cleanText('Débit TWINT 0400005069593876')).toEqual({
      payee: null,
      description: null,
    })
  })
})
