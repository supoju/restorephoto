// Client-only presentation contract. Never persist identity or send it to analytics.
export interface AccountIdentity { email: string; name: string | null }

export function accountIdentity(body: unknown): AccountIdentity | null {
  if (!body || typeof body !== 'object') return null;
  const account = body as { authenticated?: unknown; provider?: unknown; identity?: unknown };
  if (account.authenticated !== true || account.provider !== 'google' || !account.identity || typeof account.identity !== 'object') return null;
  const identity = account.identity as { email?: unknown; email_verified?: unknown; name?: unknown };
  if (identity.email_verified !== true || typeof identity.email !== 'string' || !identity.email.trim()) return null;
  return { email: identity.email, name: typeof identity.name === 'string' ? identity.name.trim() || null : null };
}
