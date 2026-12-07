const assert = require('node:assert/strict');
const { once } = require('node:events');
const http = require('node:http');
const { test } = require('node:test');

async function listen(t, app) {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

async function request(url, headers) {
  const response = await fetch(url, { headers, redirect: 'manual' });
  await response.arrayBuffer();
  return response;
}

test('both public listeners enforce their own client quota before routing', async t => {
  delete process.env.TRUSTED_PROXY_CIDRS;
  const demo = await listen(t, require('../server'));
  assert.equal((await request(demo + '/')).status, 302);
  for (let i = 1; i < 300; i++) {
    assert.equal((await request(demo + '/missing', {
      'X-Forwarded-For': '192.0.2.' + (i % 250 + 1),
    })).status, 404);
  }
  const limitedPage = await request(demo + '/dashboard', { Cookie: 'example=fixture' });
  assert.equal(limitedPage.status, 429);
  assert.ok(Number(limitedPage.headers.get('retry-after')) > 0);

  let upstreamRequests = 0;
  process.env.TARGET = await listen(t, http.createServer((req, res) => {
    upstreamRequests++;
    res.end('fixture');
  }));
  process.env.EXTENSION_TARGET = process.env.TARGET;
  process.env.TRUSTED_PROXY_CIDRS = '127.0.0.1/32';
  const proxy = await listen(t, require('../proxy'));
  const client = { 'X-Forwarded-For': '192.0.2.13' };
  for (let i = 0; i < 300; i++) {
    assert.equal((await request(proxy + '/fixture', client)).status, 200);
  }
  const limitedProxy = await request(proxy + '/fixture', {
    ...client, Authorization: 'Bearer fixture',
  });
  assert.equal(limitedProxy.status, 429);
  assert.ok(Number(limitedProxy.headers.get('retry-after')) > 0);
  assert.equal(upstreamRequests, 300);
  assert.equal((await request(proxy + '/fixture', { 'X-Forwarded-For': '192.0.2.14' })).status, 200);
  assert.equal(upstreamRequests, 301);
});
