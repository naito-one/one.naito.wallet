import { wallet } from "../../db/schema";
import { defineSyncTable } from "../registry";
import { canAccessWallet } from "./access";

// a wallet's domain is itself
export const walletSync = defineSyncTable({
  name: "wallet",
  table: wallet,
  columns: {
    id: wallet.id,
    opTime: wallet.opTime,
    deleted: wallet.deleted,
    domain: wallet.id,
  },
  canAccess: canAccessWallet,
});
