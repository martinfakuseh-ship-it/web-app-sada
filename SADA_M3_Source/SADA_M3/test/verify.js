import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { MongoClient, ObjectId } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Copy .env.example to .env and configure MongoDB.');
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
const name = 'sada_test_' + new ObjectId().toHexString();
const db = client.db(name);
let child, url;
let connected = false;
let checks = 0;
async function start() {
  child = fork('./src/server.js', [], {
    env: { ...process.env, DB_NAME: name, PORT: '0' }, execArgv: []
  });
  const port = await new Promise((resolve, reject) => {
    child.once('message', resolve);
    child.once('exit', () => reject(new Error('Server exited before startup.')));
    child.once('error', reject);
  });
  url = 'http://127.0.0.1:' + port;
  console.log('START pid=' + child.pid + ' db=' + name);
}
async function stop() {
  if (!child?.connected) return;
  const done = once(child, 'exit');
  child.send('stop');
  const [code] = await done;
  console.log('STOP pid=' + child.pid + ' exit=' + code);
  assert.equal(code, 0);
}
async function request(method, suffix, expected, input) {
  const path = '/api/observations' + suffix;
  const body = typeof input === 'string' ? input : JSON.stringify(input);
  console.log(method, path);
  if (body) console.log(body.length > 1000 ? '[17,000-character note]' : body);
  const response = await fetch(url + path, {
    method, body, headers: body ? { 'Content-Type': 'application/json' } : {},
    signal: AbortSignal.timeout(10000)
  });
  const text = await response.text();
  console.log('HTTP', response.status, text || '[empty body]');
  assert.equal(response.status, expected);
  checks++;
  if (expected === 204) return assert.equal(text, '');
  assert.match(response.headers.get('content-type'), /^application\/json/);
  const result = JSON.parse(text);
  if (expected >= 400) assert.ok(result.error.code && result.error.message);
  return result;
}

try {
  await client.connect();
  connected = true;
  console.log('Node', process.version, 'MongoDB', (await db.command({ buildInfo: 1 })).version);
  await start();
  const seed = { instrument: 'Oud', date: '2026-12-20', note: 'Low strings buzz.', action: 'Move the microphone.' };
  const { item } = await request('POST', '', 201, seed);
  assert.match(item._id, /^[a-f0-9]{24}$/);
  assert.equal(item.status, 'Pending');
  for (const field of Object.keys(seed)) assert.equal(item[field], seed[field]);
  const path = '/' + item._id;
  assert.deepEqual((await request('GET', path, 200)).item, item);
  await stop();
  await start();
  assert.deepEqual((await request('GET', path, 200)).item, item);
  console.log('PASS restart: identical id and every saved field');
  const patch = { status: 'Resolved', action: 'Moved the mic back.' };
  const changed = (await request('PATCH', path, 200, patch)).item;
  assert.deepEqual(changed, { ...item, ...patch, updatedAt: changed.updatedAt });
  assert.ok(changed.updatedAt > item.updatedAt);
  const second = (await request('POST', '', 201, {instrument:'Nay',date:'2026-12-21',note:'صوت ضعيف'})).item;
  assert.equal(second.note, 'صوت ضعيف');
  assert.equal(second.action, '');
  assert.deepEqual((await request('GET', '', 200)).items, [second, changed]);
  assert.deepEqual((await request('GET', '?instrument=Oud&status=Resolved', 200)).items, [changed]);
  assert.deepEqual((await request('GET', '?instrument=Nay&status=Resolved', 200)).items, []);
  await request('DELETE', '/' + second._id, 204);
  assert.equal((await request('GET', '/' + second._id, 404)).error.code, 'NOT_FOUND');
  await request('PATCH', path, 400, {status:'Done'});
  assert.deepEqual((await request('GET', path, 200)).item, changed);
  await request('GET', '/bad-id', 400);
  await request('PATCH', path, 400, {_id: item._id});
  await request('PATCH', path, 400, {});
  await request('POST', '', 400, {...seed, note:'  '});
  await request('POST', '', 400, {...seed, date:'2026-02-30'});
  await request('GET', '?status=Pending&status=Resolved', 400);
  await request('POST', '', 400, '{');
  await request('POST', '', 413, {...seed, note:'a'.repeat(17000)});
  const col = db.collection('observations');
  const index = (await col.indexes()).find(i => i.name === 'recent_first');
  assert.deepEqual(index.key, { updatedAt: -1, _id: -1 });
  console.log('INDEX', JSON.stringify(index));
  const doc = await col.findOne({ _id: new ObjectId(item._id) });
  assert.ok(doc.createdAt instanceof Date && doc.updatedAt instanceof Date);
  assert.deepEqual(JSON.parse(JSON.stringify(doc)), changed);
  console.log('PASS BSON dates and stored document match API');
  console.log('PASS', checks, 'HTTP checks');
} finally {
  await stop();
  // Only remove the unique database created for this test run.
  try { if (connected) await db.dropDatabase(); } finally { await client.close(); }
}
