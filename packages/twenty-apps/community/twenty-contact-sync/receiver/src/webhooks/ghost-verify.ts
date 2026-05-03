import crypto from 'crypto';

/**
 * Verify a Ghost webhook signature.
 *
 * Ghost sends the signature in the `X-Ghost-Signature` header in the format:
 *   sha256=<hex>, t=<timestamp>
 *
 * The signed content is: `${rawBody}${timestamp}` (body + timestamp concatenated).
 *
 * Returns `true` if the signature is valid, `false` otherwise.
 */
export function verifyGhostSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string,
): boolean {
  if (!secret || !signatureHeader) return false;

  // Parse "sha256=<hash>, t=<timestamp>"
  const parts: Record<string, string> = {};
  for (const part of signatureHeader.split(',')) {
    const [k, v] = part.trim().split('=');
    if (k && v) parts[k.trim()] = v.trim();
  }

  const receivedSig = parts['sha256'];
  const timestamp = parts['t'];

  if (!receivedSig || !timestamp) return false;

  const signedContent = `${rawBody}${timestamp}`;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(signedContent)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(receivedSig),
      Buffer.from(expected),
    );
  } catch {
    return false;
  }
}
