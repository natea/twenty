import crypto from 'crypto';

/**
 * Verify a Chatwoot webhook HMAC-SHA256 signature.
 *
 * Chatwoot signs `${timestamp}.${body}` and sends the result as:
 *   X-Chatwoot-Signature: sha256=<hex>
 *   X-Chatwoot-Timestamp: <unix_ts>
 * (See chatwoot/lib/webhooks/trigger.rb.)
 *
 * Returns `true` if the signature is valid, `false` otherwise.
 */
export function verifyChatwootSignature(
  rawBody: string,
  signature: string,
  timestamp: string,
  secret: string,
): boolean {
  if (!secret || !signature || !timestamp) return false;

  // Strip the "sha256=" prefix Chatwoot prepends.
  const provided = signature.startsWith('sha256=') ? signature.slice('sha256='.length) : signature;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
  } catch {
    return false;
  }
}
