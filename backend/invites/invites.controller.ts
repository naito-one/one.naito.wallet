import { api, APIError } from 'encore.dev/api'
import { AdminParams, checkAdmin } from '../lib/admin'
import {
  createInvite as createSignupInvite,
  type Invite,
} from './invites.service'

interface CreateInviteParams extends AdminParams {
  /**
   * The only username the invite signs up. Leave it out for any username
   */
  username?: string
}

/**
 * Create an invite link's token, from the admin interface on the Naito One website
 */
export const createInvite = api(
  { expose: true, method: 'POST', path: '/api/invites' },
  async ({ adminToken, username }: CreateInviteParams): Promise<Invite> => {
    checkAdmin(adminToken)
    const forced = username?.trim() || null
    const created = await createSignupInvite(forced)
    if (created === 'usernameTaken') {
      throw APIError.alreadyExists(
        'an account or another invite has this username',
      )
    }
    return created
  },
)
