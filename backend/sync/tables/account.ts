import { account } from "../../db/schema";
import { defineSyncTable } from "../registry";
import { canAccessWallet } from "./access";

export const accountSync = defineSyncTable({
  name: "account",
  table: account,
  columns: {
    id: account.id,
    opTime: account.opTime,
    deleted: account.deleted,
    domain: account.walletId,
  },
  canAccess: canAccessWallet,
});
