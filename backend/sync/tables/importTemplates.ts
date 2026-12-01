import { importTemplates } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { ProtectionError } from '../types'
import { userDomain } from './domains'

/**
 * The domain is the owner's user id, so a user only syncs their own templates
 */
export const importTemplatesSync = defineSyncTable({
  name: 'import_templates',
  table: importTemplates,
  columns: {
    id: importTemplates.id,
    opTime: importTemplates.opTime,
    deleted: importTemplates.deleted,
    syncedAt: importTemplates.syncedAt,
    domain: importTemplates.ownerId,
  },
  domainType: userDomain,
  protect: eachRow(async (domainId, row) => {
    if (row.ownerId !== domainId) {
      throw new ProtectionError(
        "Tried to write a template into someone else's list",
      )
    }
    return row
  }),
})
