import { wallet } from "../../db/schema";
import { defineSyncTable } from "../registry";
import { canAccessWallet } from "./access";

// A wallet's domain is itself: you sync a wallet row if you have access to the
// wallet it represents.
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
