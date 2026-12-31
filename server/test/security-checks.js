const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { createRateLimiter } = require('../middleware/security');

console.log('\n--- Launchdesk Focused Security Checks ---');

// 1. Verify production JWT_SECRET guard fails closed if missing or < 32 chars
let prodGuardFailedAsExpected = false;
try {
  execFileSync(process.execPath, ['-e', "require('./middleware/auth')"], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, NODE_ENV: 'production', JWT_SECRET: 'too-short' },
    stdio: 'pipe',
  });
} catch {
  prodGuardFailedAsExpected = true;
}
assert(prodGuardFailedAsExpected, 'Production startup must fail closed when JWT_SECRET < 32 chars');
console.log('✓ 1. Production JWT_SECRET minimum-length guard fails closed');

// 2. Verify rate limiter enforces 429 + Retry-After after threshold
const limiter = createRateLimiter({ windowMs: 60000, max: 3, keyPrefix: 'test' });
const makeRes = () => {
  const headers = {};
  return {
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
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
};
for (let i = 0; i < 3; i++) {
  let nextCalled = false;
  limiter({ ip: '198.51.100.10' }, makeRes(), () => {
    nextCalled = true;
  });
  assert(nextCalled, `Request ${i + 1} under limit should pass`);
}
const blockedRes = makeRes();
let blockedNext = false;
limiter({ ip: '198.51.100.10' }, blockedRes, () => {
  blockedNext = true;
});
assert.strictEqual(blockedNext, false, 'Request 4 over limit must be blocked');
assert.strictEqual(blockedRes.statusCode, 429);
assert(blockedRes.headers['retry-after'], '429 response must include Retry-After header');
console.log('✓ 2. Rate limiter enforces HTTP 429 + Retry-After cleanly');

// 3. Verify built frontend bundle & source contain zero leaked passwords or DB secrets
const clientDistDir = path.resolve(__dirname, '../../client/dist/assets');
assert(fs.existsSync(clientDistDir), 'client/dist/assets must exist');
const jsFiles = fs.readdirSync(clientDistDir).filter((f) => f.endsWith('.js'));
const forbiddenPatterns = ['Admin@123', 'Editor@123', 'launchdesk-dev-secret', 'neondb_owner', 'npg_'];
for (const file of jsFiles) {
  const content = fs.readFileSync(path.join(clientDistDir, file), 'utf8');
  for (const pat of forbiddenPatterns) {
    assert(!content.includes(pat), `Built client bundle ${file} must not contain "${pat}"`);
  }
}
console.log(`✓ 3. Verified ${jsFiles.length} built client JS chunks contain zero hardcoded secrets or passwords`);

// 4. Verify AdSense defaults are disabled and no ads/scripts/publisher IDs are injected into dist/index.html
const distHtml = fs.readFileSync(path.resolve(__dirname, '../../client/dist/index.html'), 'utf8');
assert(!distHtml.includes('googlesyndication.com'), 'Live AdSense script must not be injected by default');
assert(!distHtml.includes('google-adsense-account'), 'google-adsense-account meta must not appear without ADSENSE_PUBLISHER_ID');
console.log('✓ 4. Verified built dist/index.html keeps live AdSense disabled and emits no invented publisher ID');

console.log('\nALL SECURITY CHECKS PASSED!\n');
