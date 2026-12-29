import { MongoClient } from 'mongodb';
import { once } from 'node:events';
import { createApp } from './app.js';
import { observations } from './repository.js';

const { MONGODB_URI, DB_NAME, PORT = '3001' } = process.env;
if (!MONGODB_URI || !DB_NAME || !/^\d+$/.test(PORT) || Number(PORT) > 65535)
  throw new Error('Check MONGODB_URI, DB_NAME and PORT in .env.');

const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
try {
  await client.connect();
  const repo = await observations(client.db(DB_NAME));
  const server = createApp(repo).listen(Number(PORT), '127.0.0.1');
  await once(server, 'listening');
  console.log('SADA ready on http://127.0.0.1:' + server.address().port);
  process.send?.(server.address().port);

  function stop() {
    server.close(async () => {
      await client.close();
      process.exit(0);
    });
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  if (process.send) process.once('message', stop);
} catch {
  console.error('Startup failed. Check MongoDB, permissions, port and generated session settings.');
  await client.close();
  process.exitCode = 1;
}
