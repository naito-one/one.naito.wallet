# Test practices

The rules tests follow in every workspace.

- Crypto, permissions and sync correctness are the paths where a regression costs the most, so they get tests first.
- A function that needs Postgres to answer for it, such as a sync registration's `visible` condition, goes in a suite named `*.db.test.ts` beside the code it covers, which `encore test` runs and `npm test` leaves out. `backend/sync/tables/wallets.db.test.ts` is the reference.
- A database test writes its rows through `backend/sync/tables/fixtures.ts` and leaves nothing behind, either by rolling the transaction back or by calling `cleanup`. A test of row locks has to commit its fixtures, since the second connection it opens can't see an open transaction's writes. `backend/sync/tables/writes.db.test.ts` is the reference for both shapes: fixtures committed and cleaned up, each write rolled back.
