import { hash, verify } from '@node-rs/argon2'
import { createHash, randomBytes } from 'node:crypto'

/**
 * Cryptographically secure random generator returning `L` bytes (docs/security-whitepaper.md, Section 4)
 */
export const PRG: (L: number) => Buffer = randomBytes

/**
 * SHA-256 (docs/security-whitepaper.md, Section 4)
 *
 * It is fast, so only use it on input that is already high-entropy
 */
export function HASH(x: string | Buffer): Buffer {
  return createHash('sha256').update(x).digest()
}

/**
 * Argon2id with the second recommended parameters of RFC 9106 (docs/security-whitepaper.md, Section 4)
 *
 * Returns a PHC string. That string contains its own salt and parameters. `x` must be valid UTF-8 text, otherwise `verifySHASH` rejects it
 */
export function sHASH(x: string): Promise<string> {
  return hash(x, {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  })
}

/**
 * Returns true if `digest` is the `sHASH` of `x`
 */
export function verifySHASH(digest: string, x: string): Promise<boolean> {
  return verify(digest, x)
}
