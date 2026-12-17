const { test } = require('node:test');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const { EventEmitter, once } = require('node:events');

test('public pages, validation, metadata, media responses and throttling', async t => {
  const calls = [];
  t.mock.method(cp, 'execFile', (bin, args, opts, done) => {
    calls.push(args);
    done(null, JSON.stringify({ title: 'Example', formats: [], duration: 20 }));
  });
  t.mock.method(cp, 'spawn', (bin, args) => {
    calls.push(args);
    const proc = new EventEmitter();
    proc.kill = () => {};
    fs.writeFileSync(args[args.indexOf('-o') + 1], 'test bytes');
    setImmediate(() => proc.emit('close', 0));
    return proc;
  });
  const server = require('./server').listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const get = path => fetch('http://127.0.0.1:' + server.address().port + path);
  for (const path of ['/', '/script.js', '/style.css', '/api/cookies-status']) {
    assert.equal((await get(path)).status, 200);
  }
  const url = 'https://youtu.be/abcdefghijk';
  const info = '/api/info?url=';
  const download = '/api/download?url=' + url;
  for (const input of ['', 'https://example.org/youtube.com/watch?v=abcdefghijk', url + '&url=x']) {
    assert.equal((await get(info + input)).status, 400);
  }
  assert.equal((await get(download + '&format_id=x%20y')).status, 400);
  assert.equal(calls.length, 0);
  const meta = await (await get(info + url)).json();
  assert.equal(meta.title, 'Example');
  assert.ok(calls[0].includes('https://www.youtube.com/watch?v=abcdefghijk'));
  for (const format of ['bestaudio', '137+bestaudio', 'bestvideo+bestaudio/best', '18']) {
    const r = await get(download + '&format_id=' + encodeURIComponent(format));
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), format === 'bestaudio' ? 'audio/mpeg' : 'video/mp4');
    assert.equal(await r.text(), 'test bytes');
  }
  const blocked = await get(download);
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  for (let n = 0; n < 11; n++) assert.equal((await get(info)).status, 400);
  assert.equal((await get(info + url)).status, 429);
  assert.equal(calls.length, 9);
});
