import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { MongoClient, ObjectId } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Run npm run setup and configure MongoDB.');
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
const name = 'sada_test_' + new ObjectId().toHexString();
const db = client.db(name);
let child, url, cookie = '';
async function login(username, password, status = 200) {
  const response = await fetch(url + '/api/session', {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({username,password})
  });
  assert.equal(response.status, status);
  if (status === 200) cookie = response.headers.get('set-cookie').split(';')[0];
  console.log('POST /api/session', username, response.status);
}
let connected = false;
let checks = 0;
async function start(seconds = 1800) {
  child = fork('./src/server.js', [], {
    env: { ...process.env, SESSION_SECONDS: String(seconds), DB_NAME: name, PORT: '0' }, execArgv: []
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
    method, body, headers: {cookie, ...(body ? {'Content-Type':'application/json'} : {})},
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
  await request('GET','',401);
  await login('martin', '', 401);
  await login('martin', process.env.MARTIN_PASSWORD);
  const seed = { instrument: 'Oud', date: '2026-12-20', note: 'Low strings buzz.', action: 'Move the microphone.' };
  const { item } = await request('POST', '', 201, seed);
  assert.match(item._id, /^[a-f0-9]{24}$/);
  assert.equal(item.status, 'Pending');
  for (const field of Object.keys(seed)) assert.equal(item[field], seed[field]);
  const path = '/' + item._id;
  assert.deepEqual((await request('GET', path, 200)).item, item);
  await stop();
  await start();
  await request('GET',path,401);
  await login('martin',process.env.MARTIN_PASSWORD);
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
  await request('PATCH',path,400,{ownerId:'rana'});
  await login('rana',process.env.RANA_PASSWORD);
  assert.deepEqual((await request('GET','',200)).items, []);
  await request('GET',path,404);
  await request('PATCH',path,404,{note:'Other account'});
  await request('DELETE',path,404);
  assert.equal((await fetch(url+'/api/session',{method:'DELETE',headers:{cookie}})).status,204);
  await request('POST','',401,seed);
  console.log('PASS logout: DELETE /api/session 204, previous cookie rejected');
  await stop();
  await start(2);
  await login('martin', process.env.MARTIN_PASSWORD);
  assert.deepEqual((await request('GET',path,200)).item,changed);
  await new Promise(resolve => setTimeout(resolve, 2300));
  assert.equal((await request('PATCH',path,401,{status:'Pending'})).error.code,'SESSION');
  const session = await fetch(url+'/api/session',{headers:{cookie}});
  assert.equal(session.status,200);
  assert.deepEqual(await session.json(),{user:null});
  console.log('PASS expiry: old cookie rejected after 2 seconds, session user null');
  const col = db.collection('observations');
  const index = (await col.indexes()).find(i => i.name === 'owner_recent');
  assert.deepEqual(index.key, { ownerId: 1, updatedAt: -1, _id: -1 });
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
