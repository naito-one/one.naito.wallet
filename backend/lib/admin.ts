import { APIError, Header } from 'encore.dev/api'
import { adminTokenValid } from '../deposits/deposits.service'

/**
 * Parameters of a request from the admin interface on the Naito One website
 */
export interface AdminParams {
  adminToken: Header<'X-Admin-Token'>
}

/**
 * Throw unless the request carries the admin token
 *
 * Admin routes read their own header, because `Authorization` would go through the session's auth handler
 */
export function checkAdmin(token: string) {
  if (!adminTokenValid(token)) {
    throw APIError.permissionDenied('invalid admin token')
  }
}
