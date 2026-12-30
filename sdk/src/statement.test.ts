import { expect, it } from 'vitest'
import { moneyText, readStatementLines } from './statement'

it('reads the payments of a bank statement without a wallet', () => {
  const camt = `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08">
  <BkToCstmrStmt>
    <Stmt>
      <Acct><Id><IBAN>CH93 0076 2011 6238 5295 7</IBAN></Id><Ccy>CHF</Ccy></Acct>
      <Ntry>
        <Amt Ccy="CHF">52.40</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
        <ValDt><Dt>2026-10-01</Dt></ValDt>
        <NtryDtls><TxDtls>
          <RltdPties><Cdtr><Pty><Nm>Migros Zürich</Nm></Pty></Cdtr></RltdPties>
          <RmtInf><Ustrd>Groceries</Ustrd></RmtInf>
        </TxDtls></NtryDtls>
      </Ntry>
    </Stmt>
  </BkToCstmrStmt>
</Document>`

  const lines = readStatementLines([new TextEncoder().encode(camt)])

  expect(
    lines?.map((line) => ({
      ...line,
      amount: line.amount && moneyText(line.amount),
    })),
  ).toEqual([
    {
      date: '2026-10-01',
      amount: '-52.4',
      payee: 'Migros Zürich',
      description: 'Groceries',
      account: 'CH9300762011623852957',
      currency: 'CHF',
      category: null,
      subcategory: null,
      transferTo: null,
      pending: false,
    },
  ])
})
