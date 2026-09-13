import { hash, verify } from '@node-rs/argon2'
import { createHash, createHmac, randomBytes } from 'node:crypto'

/**
 * The platform's cryptographically secure pseudo-random generator, returning `L` bytes (docs/security-whitepaper.md, Section 4's `PRG`)
 */
export const PRG: (L: number) => Buffer = randomBytes

/**
 * SHA-256 (docs/security-whitepaper.md, Section 4's `HASH`). Fast, so only for an input that is already high-entropy
 */
export function HASH(x: string | Buffer): Buffer {
  return createHash('sha256').update(x).digest()
}

/**
 * HMAC-SHA-256 (docs/security-whitepaper.md, Section 4's `MAC`)
 */
export function MAC(K: string | Buffer, m: string | Buffer): Buffer {
  return createHmac('sha256', K).update(m).digest()
}

/**
 * Argon2id, the library's default algorithm, at RFC 9106's second recommended option (docs/security-whitepaper.md, Section 4's `sHASH`). The PHC string it returns carries its own salt and parameters
 *
 * `x` must be valid UTF-8 text, since `verifySHASH` rejects anything else
 */
export function sHASH(x: string): Promise<string> {
  return hash(x, {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  })
}

/**
 * Whether `x` is what `digest` was produced from by `sHASH`
 */
export function verifySHASH(digest: string, x: string): Promise<boolean> {
  return verify(digest, x)
}
