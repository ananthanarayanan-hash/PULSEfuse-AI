import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/analyze.js';

const ORIGINAL_API_KEY = process.env.GEMINI_API_KEY;

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function createMockReq({ method = 'POST', body = {}, headers = {}, ip = '10.0.0.1' } = {}) {
  return {
    method,
    body,
    headers: {
      'x-forwarded-for': ip,
      ...headers,
    },
    socket: { remoteAddress: ip },
  };
}

afterEach(() => {
  if (ORIGINAL_API_KEY === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = ORIGINAL_API_KEY;
  }
});

describe('api/analyze.js request validation & error handling', () => {
  it('rejects non-POST requests with HTTP 405', async () => {
    const req = createMockReq({ method: 'GET', ip: '10.0.1.1' });
    const res = createMockRes();

    await handler(req, res);

    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.Allow, 'POST');
    assert.equal(res.body.code, 'METHOD_NOT_ALLOWED');
  });

  it('rejects missing GEMINI_API_KEY with HTTP 503', async () => {
    delete process.env.GEMINI_API_KEY;
    const req = createMockReq({
      method: 'POST',
      body: { text: 'Flood emergency in Mumbai' },
      ip: '10.0.1.2',
    });
    const res = createMockRes();

    await handler(req, res);

    assert.equal(res.statusCode, 503);
    assert.equal(res.body.code, 'MISSING_API_KEY');
  });

  it('rejects empty multimodal payloads with HTTP 400', async () => {
    process.env.GEMINI_API_KEY = 'dummy-key-for-validation';
    const req = createMockReq({
      method: 'POST',
      body: { text: '   ' },
      ip: '10.0.1.3',
    });
    const res = createMockRes();

    await handler(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, 'INVALID_PAYLOAD');
  });

  it('rejects payloads exceeding 4 MB with HTTP 413', async () => {
    process.env.GEMINI_API_KEY = 'dummy-key-for-validation';
    const oversizedText = 'A'.repeat(4 * 1024 * 1024 + 100);
    const req = createMockReq({
      method: 'POST',
      body: { text: oversizedText },
      ip: '10.0.1.4',
    });
    const res = createMockRes();

    await handler(req, res);

    assert.equal(res.statusCode, 413);
    assert.equal(res.body.code, 'PAYLOAD_TOO_LARGE');
  });
});
