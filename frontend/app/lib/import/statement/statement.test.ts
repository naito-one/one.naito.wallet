import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { moneyToNumber } from '../../money'
import { readImportFile } from '../file'
import { readRows, type SourceRow } from '../sheet'
import { STATEMENT_SETTINGS } from '.'

function utf8(text: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(text)
}

/**
 * Encode `text` as ISO-8859-1. Only covers the characters these tests use
 */
function latin1(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from([...text], (char) => char.charCodeAt(0))
}

function localDay(date: Date | null): string | null {
  if (!date) {
    return null
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function amount(row: SourceRow): number | null {
  return row.value === null ? null : moneyToNumber(row.value)
}

/**
 * The fields of a row these tests check
 */
function shown(row: SourceRow) {
  return {
    date: localDay(row.datetime),
    value: amount(row),
    payee: row.payee,
    description: row.description,
    account: row.account,
    currency: row.currency,
  }
}

/**
 * Read `content` as the file `name`, as a statement, without taking the payee out of the description
 */
async function statementRows(
  content: string | Uint8Array<ArrayBuffer>,
  name: string,
): Promise<SourceRow[]> {
  const read = await readImportFile(
    new File([typeof content === 'string' ? utf8(content) : content], name),
  )
  if (read.kind !== 'statement') {
    throw new Error(`Read as ${read.kind}`)
  }
  return readRows(read.sheet, { ...STATEMENT_SETTINGS, cleanText: false })
}

function zip(files: Record<string, Uint8Array>): Uint8Array<ArrayBuffer> {
  const archive = XLSX.CFB.utils.cfb_new({ fileType: 'zip' })
  for (const [name, content] of Object.entries(files)) {
    XLSX.CFB.utils.cfb_add(archive, name, content)
  }
  return new Uint8Array(
    XLSX.CFB.write(archive, { fileType: 'zip', type: 'array' }),
  )
}

function camt053(entries: string, iban = 'CH93 0076 2011 6238 5295 7') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08">
  <BkToCstmrStmt>
    <GrpHdr><MsgId>MSG1</MsgId><CreDtTm>2026-11-01T06:00:00</CreDtTm></GrpHdr>
    <Stmt>
      <Id>STMT1</Id>
      <Acct><Id><IBAN>${iban}</IBAN></Id><Ccy>CHF</Ccy></Acct>
      <Bal><Tp><CdOrPrtry><Cd>OPBD</Cd></CdOrPrtry></Tp><Amt Ccy="CHF">1000.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><Dt><Dt>2026-10-01</Dt></Dt></Bal>
      ${entries}
    </Stmt>
  </BkToCstmrStmt>
</Document>`
}

describe('CAMT', () => {
  it('reads booked entries with their value date, sign, counterparty and remittance text', async () => {
    const rows = await statementRows(
      camt053(`
      <Ntry>
        <Amt Ccy="CHF">52.40</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <BookgDt><Dt>2026-10-02</Dt></BookgDt><ValDt><Dt>2026-10-01</Dt></ValDt>
        <AcctSvcrRef>REF1</AcctSvcrRef>
        <AddtlNtryInf>Debit card payment</AddtlNtryInf>
        <NtryDtls><TxDtls>
          <RltdPties>
            <Dbtr><Pty><Nm>Account Holder</Nm></Pty></Dbtr>
            <Cdtr><Pty><Nm>Migros Zürich</Nm></Pty></Cdtr>
          </RltdPties>
          <RmtInf><Ustrd>Groceries</Ustrd><Ustrd>week 40</Ustrd></RmtInf>
        </TxDtls></NtryDtls>
      </Ntry>
      <Ntry>
        <Amt Ccy="CHF">3200.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <BookgDt><DtTm>2026-10-25T08:00:00</DtTm></BookgDt>
        <NtryDtls><TxDtls>
          <RltdPties><Dbtr><Nm>Employer AG</Nm></Dbtr></RltdPties>
          <AddtlTxInf>Salary October</AddtlTxInf>
        </TxDtls></NtryDtls>
      </Ntry>`),
      'statement.xml',
    )

    expect(rows.map(shown)).toEqual([
      {
        date: '2026-10-01',
        value: -52.4,
        payee: 'Migros Zürich',
        description: 'Groceries week 40',
        account: 'CH9300762011623852957',
        currency: 'CHF',
      },
      {
        date: '2026-10-25',
        value: 3200,
        payee: 'Employer AG',
        description: 'Salary October',
        account: 'CH9300762011623852957',
        currency: 'CHF',
      },
    ])
  })

  it('marks pending entries, and leaves out entries given for information only', async () => {
    const rows = await statementRows(
      camt053(`
      <Ntry>
        <Amt Ccy="CHF">9.90</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <ValDt><Dt>2026-10-30</Dt></ValDt>
        <AddtlNtryInf>Kiosk</AddtlNtryInf>
      </Ntry>
      <Ntry>
        <Amt Ccy="CHF">150.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>PDNG</Cd></Sts>
        <BookgDt><Dt>2026-10-31</Dt></BookgDt>
        <AddtlNtryInf>Card reservation Shell</AddtlNtryInf>
      </Ntry>
      <Ntry>
        <Amt Ccy="CHF">20.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>INFO</Cd></Sts>
        <BookgDt><Dt>2026-10-31</Dt></BookgDt>
        <AddtlNtryInf>Standing order due</AddtlNtryInf>
      </Ntry>`),
      'statement.xml',
    )

    expect(rows.map((row) => [row.description, row.pending])).toEqual([
      ['Kiosk', false],
      ['Card reservation Shell', true],
    ])
  })

  it('takes the payee of a returned debit from the original creditor', async () => {
    const rows = await statementRows(
      camt053(`
      <Ntry>
        <Amt Ccy="CHF">112.50</Amt><CdtDbtInd>CRDT</CdtDbtInd><RvslInd>true</RvslInd><Sts>BOOK</Sts>
        <ValDt><Dt>2026-10-05</Dt></ValDt>
        <NtryDtls><TxDtls>
          <RltdPties>
            <Dbtr><Nm>Account Holder</Nm></Dbtr>
            <Cdtr><Nm>ACME Insurance</Nm></Cdtr>
          </RltdPties>
        </TxDtls></NtryDtls>
      </Ntry>`),
      'statement.xml',
    )

    expect(rows.map((row) => [row.payee, amount(row)])).toEqual([
      ['ACME Insurance', 112.5],
    ])
  })

  it('splits a batch into its payments when they add up to the entry, and keeps it whole otherwise', async () => {
    const tx = (amount: string, name: string) => `
      <TxDtls>
        <AmtDtls><TxAmt><Amt Ccy="CHF">${amount}</Amt></TxAmt></AmtDtls>
        <RltdPties><Cdtr><Nm>${name}</Nm></Cdtr></RltdPties>
      </TxDtls>`
    const rows = await statementRows(
      camt053(`
      <Ntry>
        <Amt Ccy="CHF">150.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <ValDt><Dt>2026-10-03</Dt></ValDt>
        <AddtlNtryInf>Collective order</AddtlNtryInf>
        <NtryDtls><Btch><NbOfTxs>2</NbOfTxs></Btch>${tx('100.00', 'Landlord')}${tx('50.00', 'Power Co')}</NtryDtls>
      </Ntry>
      <Ntry>
        <Amt Ccy="CHF">80.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <ValDt><Dt>2026-10-04</Dt></ValDt>
        <AddtlNtryInf>Collective order</AddtlNtryInf>
        <NtryDtls>${tx('50.00', 'Garage')}${tx('20.00', 'Bakery')}</NtryDtls>
      </Ntry>`),
      'statement.xml',
    )

    expect(
      rows.map((row) => [row.payee, row.description, amount(row)]),
    ).toEqual([
      ['Landlord', null, -100],
      ['Power Co', null, -50],
      [null, 'Collective order', -80],
    ])
  })

  it('describes a payment with only a structured reference by its additional remittance text', async () => {
    const rows = await statementRows(
      camt053(`
      <Ntry>
        <Amt Ccy="CHF">89.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <ValDt><Dt>2026-10-06</Dt></ValDt>
        <AddtlNtryInf>QR bill payment</AddtlNtryInf>
        <NtryDtls><TxDtls>
          <RltdPties><Cdtr><Nm>Swisscom</Nm></Cdtr></RltdPties>
          <RmtInf><Strd>
            <CdtrRefInf><Tp><CdOrPrtry><Prtry>QRR</Prtry></CdOrPrtry></Tp><Ref>210000000003139471430009017</Ref></CdtrRefInf>
            <AddtlRmtInf>Invoice October</AddtlRmtInf>
          </Strd></RmtInf>
        </TxDtls></NtryDtls>
      </Ntry>`),
      'statement.xml',
    )

    expect(rows.map((row) => row.description)).toEqual(['Invoice October'])
  })

  it('reads a camt.054 notification with prefixed elements in its declared encoding', async () => {
    const xml = `<?xml version="1.0" encoding="ISO-8859-1"?>
<ns2:Document xmlns:ns2="urn:iso:std:iso:20022:tech:xsd:camt.054.001.04">
  <ns2:BkToCstmrDbtCdtNtfctn>
    <ns2:Ntfctn>
      <ns2:Acct><ns2:Id><ns2:Othr><ns2:Id>0123456789</ns2:Id></ns2:Othr></ns2:Id></ns2:Acct>
      <ns2:Ntry>
        <ns2:Amt Ccy="EUR">4.20</ns2:Amt><ns2:CdtDbtInd>DBIT</ns2:CdtDbtInd><ns2:Sts>BOOK</ns2:Sts>
        <ns2:BookgDt><ns2:Dt>2026-10-07</ns2:Dt></ns2:BookgDt>
        <ns2:NtryDtls><ns2:TxDtls>
          <ns2:RltdPties><ns2:Cdtr><ns2:Nm>Bäckerei Müller &amp; Söhne</ns2:Nm></ns2:Cdtr></ns2:RltdPties>
        </ns2:TxDtls></ns2:NtryDtls>
      </ns2:Ntry>
    </ns2:Ntfctn>
  </ns2:BkToCstmrDbtCdtNtfctn>
</ns2:Document>`
    const rows = await statementRows(latin1(xml), 'notification.xml')

    expect(rows.map(shown)).toEqual([
      {
        date: '2026-10-07',
        value: -4.2,
        payee: 'Bäckerei Müller & Söhne',
        description: null,
        account: '0123456789',
        currency: 'EUR',
      },
    ])
  })

  it('reads every statement of a ZIP archive of day files', async () => {
    const day = (date: string, name: string) =>
      utf8(
        camt053(`
      <Ntry>
        <Amt Ccy="CHF">10.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <ValDt><Dt>${date}</Dt></ValDt>
        <NtryDtls><TxDtls><RltdPties><Cdtr><Nm>${name}</Nm></Cdtr></RltdPties></TxDtls></NtryDtls>
      </Ntry>`),
      )
    const rows = await statementRows(
      zip({
        'camt053_20261008.xml': day('2026-10-08', 'Kiosk'),
        'camt053_20261009.xml': day('2026-10-09', 'Coop'),
      }),
      'statements.zip',
    )

    expect(rows.map((row) => [localDay(row.datetime), row.payee])).toEqual([
      ['2026-10-08', 'Kiosk'],
      ['2026-10-09', 'Coop'],
    ])
  })
})

describe('Encodings', () => {
  it('recognises a statement behind a UTF-8 byte order mark', async () => {
    const qif = '\uFEFF!Type:Bank\nD31/10/2026\nT-4.50\nPCafé\n^'
    const rows = await statementRows(qif, 'export.qif')

    expect(rows.map((row) => row.payee)).toEqual(['Café'])
  })

  it('reads a statement in UTF-16', async () => {
    const xml = camt053(`
      <Ntry>
        <Amt Ccy="CHF">7.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <ValDt><Dt>2026-10-10</Dt></ValDt>
        <NtryDtls><TxDtls><RltdPties><Cdtr><Nm>Bäckerei</Nm></Cdtr></RltdPties></TxDtls></NtryDtls>
      </Ntry>`).replace('encoding="UTF-8"', 'encoding="UTF-16"')
    const bytes = new Uint8Array(2 + xml.length * 2)
    bytes.set([0xff, 0xfe])
    for (let i = 0; i < xml.length; i++) {
      bytes[2 + i * 2] = xml.charCodeAt(i)
    }
    const rows = await statementRows(bytes, 'statement.xml')

    expect(rows.map((row) => row.payee)).toEqual(['Bäckerei'])
  })
})

describe('MT940', () => {
  it('reads German structured purposes, signs and reversals, and the IBAN of the account', async () => {
    const mt940 = [
      '{1:F01BANKDEFFAXXX0000000000}{2:I940BANKDEFFXXXXN}{4:',
      ':20:STARTUMSE',
      ':25:DE89370400440532013000EUR',
      ':28C:00001/001',
      ':60F:C261001EUR1000,00',
      ':61:2610011001DR64,20NDDTNONREF//4711',
      '/OCMT/EUR64,20/',
      ':86:105?00SEPA-LASTSCHRIFT?20EREF+123 MREF+M1 CRED+DE98ZZZ?21SVWZ+Strom Oktober Kun',
      'de 42?30COBADEFFXXX?31DE02100100100006820101?32Stadtwerke Beispielsta?33dt',
      ':61:2610021002CR2450,00NTRFNONREF',
      ':86:166?00GUTSCHRIFT?20SVWZ+Gehalt Oktober?32Arbeitgeber GmbH',
      ':61:2610031003RD12,90NMSCNONREF',
      ':86:?00STORNO?20Rueckbuchung',
      ':62F:C261003EUR3398,70',
      '-}',
    ].join('\r\n')
    const rows = await statementRows(mt940, 'export.sta')

    expect(rows.map(shown)).toEqual([
      {
        date: '2026-10-01',
        value: -64.2,
        payee: 'Stadtwerke Beispielstadt',
        description: 'Strom Oktober Kunde 42',
        account: 'DE89370400440532013000',
        currency: 'EUR',
      },
      {
        date: '2026-10-02',
        value: 2450,
        payee: 'Arbeitgeber GmbH',
        description: 'Gehalt Oktober',
        account: 'DE89370400440532013000',
        currency: 'EUR',
      },
      {
        date: '2026-10-03',
        value: 12.9,
        payee: null,
        description: 'Rueckbuchung',
        account: 'DE89370400440532013000',
        currency: 'EUR',
      },
    ])
  })

  it('reads the Dutch keyed purposes', async () => {
    const mt940 = [
      ':20:940S261001',
      ':25:NL69INGB0123456789EUR',
      ':60F:C261001EUR100,00',
      ':61:261001D25,00NTRFNONREF//1',
      ':86:/TRTP/SEPA OVERBOEKING/IBAN/NL44RABO0123456789/BIC/RABONL2U/NAME/J',
      'ansen/REMI/USTD//Huur oktober/EREF/NOTPROVIDED',
      ':62F:C261001EUR75,00',
    ].join('\n')
    const rows = await statementRows(mt940, 'mt940.txt')

    expect(rows.map((row) => [row.payee, row.description])).toEqual([
      ['Jansen', 'Huur oktober'],
    ])
  })

  it('keeps unstructured text as the description', async () => {
    const mt940 = [
      ':20:STMT',
      ':25:12345678/0123456789',
      ':60F:C261001CHF100,00',
      ':61:261005D7,50NMSCNONREF',
      ':86:Debit card payment',
      'Cafe Central Zurich',
      ':62F:C261005CHF92,50',
    ].join('\n')
    const rows = await statementRows(mt940, 'statement.mt940')

    expect(
      rows.map((row) => [row.account, row.payee, row.description]),
    ).toEqual([
      ['12345678/0123456789', null, 'Debit card payment\nCafe Central Zurich'],
    ])
  })

  it("reads a payment without a transaction type, and leaves out the bank's own fields after its purpose", async () => {
    const mt940 = [
      ':20:STMT',
      ':25:NO9386011117947',
      ':60F:C261001NOK100,00',
      ':61:261006D12,50',
      ':86:Kiosk',
      ':NS:22Internal reference',
      ':62F:C261006NOK87,50',
    ].join('\n')
    const rows = await statementRows(mt940, 'statement.sta')

    expect(rows.map((row) => [amount(row), row.description])).toEqual([
      [-12.5, 'Kiosk'],
    ])
  })

  it('reads an MT942 intraday report, whose currency comes from its floor limit', async () => {
    const mt942 = [
      ':20:INTRADAY',
      ':25:CH9300762011623852957',
      ':28C:1/1',
      ':34F:CHF0,',
      ':13D:2610091200+0100',
      ':61:261009D19,95NTRFNONREF',
      ':86:?00Kartenzahlung?32Digitec',
      ':90D:1CHF19,95',
    ].join('\n')
    const rows = await statementRows(mt942, 'today.sta')

    expect(rows.map(shown)).toEqual([
      {
        date: '2026-10-09',
        value: -19.95,
        payee: 'Digitec',
        description: 'Kartenzahlung',
        account: 'CH9300762011623852957',
        currency: 'CHF',
      },
    ])
  })
})

describe('OFX', () => {
  it('reads an SGML statement in its declared character set', async () => {
    const ofx = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<SIGNONMSGSRSV1><SONRS><STATUS><CODE>0<SEVERITY>INFO</STATUS><DTSERVER>20261101<LANGUAGE>FRA</SONRS></SIGNONMSGSRSV1>
<BANKMSGSRSV1><STMTTRNRS><TRNUID>1<STATUS><CODE>0<SEVERITY>INFO</STATUS>
<STMTRS><CURDEF>EUR
<BANKACCTFROM><BANKID>30004<BRANCHID>00001<ACCTID>00012345678<ACCTTYPE>CHECKING</BANKACCTFROM>
<BANKTRANLIST><DTSTART>20261001<DTEND>20261031
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261014120000.000[-5:EST]<TRNAMT>-30,000<FITID>A1<NAME>Café de Flore<MEMO>Café de Flore</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261015<TRNAMT>1250.5<FITID>A2<NAME>VIR SEPA<MEMO>Remboursement</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261016<TRNAMT>0.00<FITID>A3<NAME>Card check</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL><BALAMT>1220.50<DTASOF>20261031</LEDGERBAL>
</STMTRS></STMTTRNRS></BANKMSGSRSV1>
</OFX>`
    const rows = await statementRows(latin1(ofx), 'releve.ofx')

    expect(rows.map(shown)).toEqual([
      {
        date: '2026-10-14',
        value: -30,
        payee: 'Café de Flore',
        description: null,
        account: '00012345678',
        currency: 'EUR',
      },
      {
        date: '2026-10-15',
        value: 1250.5,
        payee: 'VIR SEPA',
        description: 'Remboursement',
        account: '00012345678',
        currency: 'EUR',
      },
    ])
  })

  it('reads the bank and card statements of an XML file, without its investment cash', async () => {
    const ofx = `<?xml version="1.0" encoding="UTF-8"?>
<?OFX OFXHEADER="200" VERSION="220" SECURITY="NONE" OLDFILEUID="NONE" NEWFILEUID="NONE"?>
<OFX>
  <BANKMSGSRSV1><STMTTRNRS><STMTRS>
    <CURDEF>USD</CURDEF>
    <BANKACCTFROM><BANKID>1</BANKID><ACCTID>1111</ACCTID><ACCTTYPE>CHECKING</ACCTTYPE></BANKACCTFROM>
    <BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261020</DTPOSTED><TRNAMT>-12.34</TRNAMT><FITID>B1</FITID><PAYEE><NAME>Corner Store</NAME></PAYEE></STMTTRN>
    </BANKTRANLIST>
  </STMTRS></STMTTRNRS></BANKMSGSRSV1>
  <CREDITCARDMSGSRSV1><CCSTMTTRNRS><CCSTMTRS>
    <CURDEF>USD</CURDEF>
    <CCACCTFROM><ACCTID>XXXX4321</ACCTID></CCACCTFROM>
    <BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261021</DTPOSTED><TRNAMT>-45.00</TRNAMT><FITID>C1</FITID><NAME>Gas Station</NAME></STMTTRN>
    </BANKTRANLIST>
  </CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1>
  <INVSTMTMSGSRSV1><INVSTMTTRNRS><INVSTMTRS>
    <CURDEF>USD</CURDEF>
    <INVACCTFROM><BROKERID>broker</BROKERID><ACCTID>9999</ACCTID></INVACCTFROM>
    <INVTRANLIST>
      <INVBANKTRAN><STMTTRN><TRNTYPE>CREDIT</TRNTYPE><DTPOSTED>20261022</DTPOSTED><TRNAMT>500.00</TRNAMT><FITID>D1</FITID><NAME>Dividend</NAME></STMTTRN><SUBACCTFUND>CASH</SUBACCTFUND></INVBANKTRAN>
    </INVTRANLIST>
  </INVSTMTRS></INVSTMTTRNRS></INVSTMTMSGSRSV1>
</OFX>`
    const rows = await statementRows(ofx, 'download.qfx')

    expect(rows.map((row) => [row.account, row.payee, amount(row)])).toEqual([
      ['1111', 'Corner Store', -12.34],
      ['XXXX4321', 'Gas Station', -45],
    ])
  })

  it('reads the pending payments of a statement, dated by their transaction', async () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?OFX OFXHEADER="200" VERSION="211" SECURITY="NONE" OLDFILEUID="NONE" NEWFILEUID="NONE"?>
<OFX>
  <BANKMSGSRSV1><STMTTRNRS><STMTRS>
    <CURDEF>EUR</CURDEF>
    <BANKACCTFROM><BANKID>1</BANKID><ACCTID>FR7630006000011234567890189</ACCTID><ACCTTYPE>CHECKING</ACCTTYPE></BANKACCTFROM>
    <BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261020</DTPOSTED><TRNAMT>-12.34</TRNAMT><FITID>B1</FITID><NAME>Corner Store</NAME></STMTTRN>
    </BANKTRANLIST>
    <BANKTRANLISTP>
      <STMTTRNP><TRNTYPE>DEBIT</TRNTYPE><DTTRAN>20261022</DTTRAN><DTEXPIRE>20261030</DTEXPIRE><TRNAMT>-150.00</TRNAMT><NAME>Hotel du Lac</NAME></STMTTRNP>
    </BANKTRANLISTP>
  </STMTRS></STMTTRNRS></BANKMSGSRSV1>
</OFX>`
    const rows = await statementRows(xml, 'export.ofx')

    expect(
      rows.map((row) => [localDay(row.datetime), row.payee, row.pending]),
    ).toEqual([
      ['2026-10-20', 'Corner Store', false],
      ['2026-10-22', 'Hotel du Lac', true],
    ])
  })

  it('applies the corrections whose original is in the file and leaves out the others', async () => {
    const trn = (fields: string) => `<STMTTRN><TRNTYPE>DEBIT${fields}</STMTTRN>`
    const ofx = `OFXHEADER:100
DATA:OFXSGML

<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>USD
<BANKACCTFROM><ACCTID>1111</BANKACCTFROM>
<BANKTRANLIST>
${trn('<DTPOSTED>20261001<TRNAMT>-10<FITID>1<NAME>Deleted')}
${trn('<DTPOSTED>20261001<TRNAMT>-10<FITID>2<CORRECTFITID>1<CORRECTACTION>DELETE<NAME>Deleted')}
${trn('<DTPOSTED>20261002<TRNAMT>-20<FITID>3<NAME>Replaced')}
${trn('<DTPOSTED>20261002<TRNAMT>-25<FITID>4<CORRECTFITID>3<CORRECTACTION>REPLACE<NAME>Replacement')}
${trn('<DTPOSTED>20261003<TRNAMT>-30<FITID>5<CORRECTFITID>0<CORRECTACTION>REPLACE<NAME>Earlier file')}
${trn('<DTPOSTED>20261004<TRNAMT>-40<FITID>6<NAME>Kept')}
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`
    const rows = await statementRows(ofx, 'download.ofx')

    expect(rows.map((row) => row.payee)).toEqual(['Replacement', 'Kept'])
  })
})

describe('QIF', () => {
  it('reads a bank account with its categories, transfers and day-first dates', async () => {
    const qif = [
      '!Type:Bank',
      'D31/10/2026',
      'T-1,234.50',
      'PFurniture Shop',
      'MSofa',
      'LHome:Furniture/Renovation',
      '^',
      "D1/11'26",
      'U-200.00',
      'T-200.00',
      'PTransfer',
      'L[Savings]/Goal',
      '^',
      'D 2/11/26',
      'T15',
      'PFriend',
      '^',
    ].join('\n')
    const rows = await statementRows(qif, 'export.qif')

    expect(
      rows.map((row) => ({
        ...shown(row),
        category: row.category,
        subcategory: row.subcategory,
        transfer: row.transfer,
        toAccount: row.toAccount,
      })),
    ).toEqual([
      {
        date: '2026-10-31',
        value: -1234.5,
        payee: 'Furniture Shop',
        description: 'Sofa',
        account: null,
        currency: null,
        category: 'Home',
        subcategory: 'Furniture',
        transfer: false,
        toAccount: null,
      },
      {
        date: '2026-11-01',
        value: -200,
        payee: 'Transfer',
        description: null,
        account: null,
        currency: null,
        category: null,
        subcategory: null,
        transfer: true,
        toAccount: 'Savings',
      },
      {
        date: '2026-11-02',
        value: 15,
        payee: 'Friend',
        description: null,
        account: null,
        currency: null,
        category: null,
        subcategory: null,
        transfer: false,
        toAccount: null,
      },
    ])
  })

  it('names the accounts of a full export and skips its investments and lists', async () => {
    const qif = [
      '!Option:AutoSwitch',
      '!Account',
      'NChecking',
      'TBank',
      '^',
      'NBrokerage',
      'TInvst',
      '^',
      '!Clear:AutoSwitch',
      '!Type:Cat',
      'NFood',
      'E',
      '^',
      '!Account',
      'NChecking',
      'TBank',
      '^',
      '!Type:Bank',
      'D03/01/2026',
      'T-5.00',
      'PCoffee',
      '^',
      '!Account',
      'NBrokerage',
      'TInvst',
      '^',
      '!Type:Invst',
      'D03/02/2026',
      'NBuy',
      'YACME',
      'I10.00',
      'Q5',
      'T50.00',
      '^',
      '!Account',
      'NVisa',
      'TCCard',
      '^',
      '!Type:CCard',
      'D03/04/2026',
      'T-60.00',
      'PRestaurant',
      '^',
    ].join('\r\n')
    const rows = await statementRows(qif, 'all.qif')

    expect(
      rows.map((row) => [localDay(row.datetime), row.account, row.payee]),
    ).toEqual([
      ['2026-03-01', 'Checking', 'Coffee'],
      ['2026-03-04', 'Visa', 'Restaurant'],
    ])
  })

  it('keeps splits of one category as one record and splits the others by category', async () => {
    const qif = [
      '!Type:Bank',
      'D10/01/2026',
      'T-100.00',
      'PSupermarket',
      'L--Split--',
      'SFood',
      '$-60.00',
      'SHousehold',
      'EDetergent',
      '$-30.00',
      'SFood',
      '$-10.00',
      '^',
      'D10/02/2026',
      'T-50.00',
      'PPharmacy',
      'SHealth',
      '$-20.00',
      'SHealth',
      '$-30.00',
      '^',
      'D10/03/2026',
      'T-80.00',
      'PMarket',
      'SFood',
      '$-60.00',
      'SHousehold',
      '$-30.00',
      '^',
    ].join('\n')
    const rows = await statementRows(qif, 'splits.qif')

    expect(rows.map((row) => [row.payee, row.category, amount(row)])).toEqual([
      ['Supermarket', 'Food', -70],
      ['Supermarket', 'Household', -30],
      ['Pharmacy', 'Health', -50],
      ['Market', null, -80],
    ])
  })

  it('reads a file without a header, its dates month first when they read either way', async () => {
    const qif = ['D3/4/2026', 'T-12.00', 'PBakery', '^'].join('\n')
    const rows = await statementRows(qif, 'export.txt')

    expect(rows.map((row) => [localDay(row.datetime), row.payee])).toEqual([
      ['2026-03-04', 'Bakery'],
    ])
  })
})
