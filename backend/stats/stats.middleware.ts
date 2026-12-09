import { APIError, ErrCode, middleware } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { recordRequest } from './stats.service'

/**
 * HTTP status Encore answers each error code with
 */
const HTTP_STATUS: Record<ErrCode, number> = {
  [ErrCode.OK]: 200,
  [ErrCode.Canceled]: 499,
  [ErrCode.Unknown]: 500,
  [ErrCode.InvalidArgument]: 400,
  [ErrCode.DeadlineExceeded]: 504,
  [ErrCode.NotFound]: 404,
  [ErrCode.AlreadyExists]: 409,
  [ErrCode.PermissionDenied]: 403,
  [ErrCode.ResourceExhausted]: 429,
  [ErrCode.FailedPrecondition]: 400,
  [ErrCode.Aborted]: 409,
  [ErrCode.OutOfRange]: 400,
  [ErrCode.Unimplemented]: 501,
  [ErrCode.Internal]: 500,
  [ErrCode.Unavailable]: 503,
  [ErrCode.DataLoss]: 500,
  [ErrCode.Unauthenticated]: 401,
}

/**
 * Count each request to a service's endpoints, with the status of its answer. Coolify and Grafana poll `health` and `stats`, so those two don't list it
 *
 * A request Encore refuses before any service runs isn't counted, such as one without a valid token to an endpoint that needs one, or with a body that doesn't decode. The auth handler counts the tokens it refuses as failures
 */
export const statsMiddleware = middleware(async (req, next) => {
  const meta = req.requestMeta
  const endpoint =
    meta?.type === 'api-call'
      ? `${meta.api.service}.${meta.api.endpoint}`
      : 'unknown'
  const userId = getAuthData()?.userID
  try {
    const resp = await next(req)
    // a stream's handler returns when its connection closes
    const status = req.rawResponse?.statusCode ?? (req.stream ? 101 : 200)
    recordRequest(endpoint, status, userId)
    return resp
  } catch (err) {
    recordRequest(
      endpoint,
      err instanceof APIError ? HTTP_STATUS[err.code] : 500,
      userId,
    )
    throw err
  }
})
