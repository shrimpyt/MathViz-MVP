// ── Invite links ─────────────────────────────────────────────────────────────
// A single-purpose link: whoever opens it and signs in gets Founder Pro
// (the founders flag on their user row: lifetime Pro, no charge). The link
// carries a random token; only its sha256 is stored, so a database leak
// doesn't leak usable links. Invites are created out of band (a D1 insert
// by the operator), never through the API, so no endpoint can mint Pro
// accounts. Each invite has a use cap (usually 1) and an expiry.

export const INVITES_DDL = [
  `CREATE TABLE IF NOT EXISTS invites (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    note TEXT NOT NULL DEFAULT '',
    max_uses INTEGER NOT NULL DEFAULT 1,
    uses INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
];

export interface InviteRow {
  id: string;
  token_hash: string;
  note: string;
  max_uses: number;
  uses: number;
  expires_at: number;
  revoked: number;
  created_at: number;
}

export type InviteBlocker = "not_found" | "revoked" | "expired" | "used_up";

/** Why an invite can't be used right now, or null when it can. */
export function inviteBlocker(row: InviteRow | null, nowSec: number): InviteBlocker | null {
  if (!row) return "not_found";
  if (row.revoked) return "revoked";
  if (row.expires_at <= nowSec) return "expired";
  if (row.uses >= row.max_uses) return "used_up";
  return null;
}

/** Tokens are 64 lowercase hex chars (32 random bytes), the same shape as
 *  session tokens. Anything else is rejected before a database lookup. */
export function isInviteToken(v: unknown): v is string {
  return typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
}
