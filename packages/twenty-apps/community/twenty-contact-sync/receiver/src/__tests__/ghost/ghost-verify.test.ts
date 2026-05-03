import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import { verifyGhostSignature } from '../../../webhooks/ghost-verify.js';

const SECRET = 'ghost-test-secret';
const BODY = JSON.stringify({ event: 'member.added', member: { current: {} } });
const TIMESTAMP = '1700000000';

function sign(body: string, timestamp: string, secret: string): string {
  const content = `${body}${timestamp}`;
  return crypto.createHmac('sha256', secret).update(content).digest('hex');
}

function buildHeader(hash: string, timestamp: string): string {
  return `sha256=${hash}, t=${timestamp}`;
}

describe('verifyGhostSignature', () => {
  it('accepts a valid Ghost signature', () => {
    const hash = sign(BODY, TIMESTAMP, SECRET);
    const header = buildHeader(hash, TIMESTAMP);
    expect(verifyGhostSignature(BODY, header, SECRET)).toBe(true);
  });

  it('rejects when hash is wrong', () => {
    const header = buildHeader('deadbeef'.repeat(8), TIMESTAMP);
    expect(verifyGhostSignature(BODY, header, SECRET)).toBe(false);
  });

  it('rejects when body has been tampered', () => {
    const hash = sign(BODY, TIMESTAMP, SECRET);
    const header = buildHeader(hash, TIMESTAMP);
    expect(verifyGhostSignature(BODY + ' extra', header, SECRET)).toBe(false);
  });

  it('rejects when timestamp is missing from header', () => {
    const hash = sign(BODY, TIMESTAMP, SECRET);
    expect(verifyGhostSignature(BODY, `sha256=${hash}`, SECRET)).toBe(false);
  });

  it('rejects when secret is empty', () => {
    const hash = sign(BODY, TIMESTAMP, SECRET);
    const header = buildHeader(hash, TIMESTAMP);
    expect(verifyGhostSignature(BODY, header, '')).toBe(false);
  });

  it('rejects empty signature header', () => {
    expect(verifyGhostSignature(BODY, '', SECRET)).toBe(false);
  });
});
