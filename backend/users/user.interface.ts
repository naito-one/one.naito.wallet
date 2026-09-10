export interface UserDto {
  id: string;
  username: string;
}

export interface CreateUserDto {
  username: string;
  // base64-encoded; see docs/security-whitepaper.md Section 5.2 for what each field carries
  salt: string;
  // FIXME: stored as given instead of sHASH(AK) — Argon2id hashing isn't wired up yet, this placeholder service just persists whatever it's sent
  authKey: string;
  encryptionPublicKey: string;
  signingPublicKey: string;
  encryptionPublicKeySignature: string;
  keyMethod: string;
}

export interface UpdateUserDto {
  username?: string;
}

export interface Response {
  success: boolean;
  message?: string; // Only set when the request failed
  result?: string | number;
}

export interface Paginated {
  count: number; // Total results across all pages, not just this one
  pageSize: number;
  totalPages: number;
  current: number;
}

export interface UserResponse {
  success: boolean;
  message?: string; // Only set when the request failed
  result?: UserDto | UserDto[];
  pagination?: Paginated;
}
