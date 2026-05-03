import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import { verifyChatwootSignature } from '../../../webhooks/chatwoot-verify.js';

const SECRET = 'test-webhook-secret';
const BODY = JSON.stringify({ event: 'contact_created', data: {} });

function sign(body: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(body).digest('hex');
}

describe('verifyChatwootSignature', () => {
  it('accepts a valid HMAC-SHA256 signature', () => {
    const sig = sign(BODY, SECRET);
    expect(verifyChatwootSignature(BODY, sig, SECRET)).toBe(true);
  });

  it('rejects an invalid signature', () => {
    expect(verifyChatwootSignature(BODY, 'bad-signature', SECRET)).toBe(false);
  });

  it('rejects when body has been tampered with', () => {
    const sig = sign(BODY, SECRET);
    const tampered = BODY + ' ';
    expect(verifyChatwootSignature(tampered, sig, SECRET)).toBe(false);
  });

  it('rejects when secret is empty', () => {
    const sig = sign(BODY, SECRET);
    expect(verifyChatwootSignature(BODY, sig, '')).toBe(false);
  });

  it('rejects when signature is empty', () => {
    expect(verifyChatwootSignature(BODY, '', SECRET)).toBe(false);
  });

  it('is not vulnerable to length extension (different secrets produce different sigs)', () => {
    const sig1 = sign(BODY, 'secret-a');
    const sig2 = sign(BODY, 'secret-b');
    expect(sig1).not.toBe(sig2);
    expect(verifyChatwootSignature(BODY, sig1, 'secret-b')).toBe(false);
  });
});
