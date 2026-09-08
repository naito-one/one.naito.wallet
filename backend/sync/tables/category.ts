import { category } from "../../db/schema";
import { defineSyncTable } from "../registry";
import { canAccessWallet } from "./access";

export const categorySync = defineSyncTable({
  name: "category",
  table: category,
  columns: {
    id: category.id,
    opTime: category.opTime,
    deleted: category.deleted,
    domain: category.walletId,
  },
  canAccess: canAccessWallet,
});
