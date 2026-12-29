import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

if (existsSync('.env')) {
  console.log('Kept the existing .env. Use its local test passwords.');
} else {
  const config = readFileSync('.env.example', 'utf8')
    .replace('SESSION_SECRET=', 'SESSION_SECRET=' + randomBytes(32).toString('hex'))
    .replace('MARTIN_PASSWORD=', 'MARTIN_PASSWORD=' + randomBytes(10).toString('hex'))
    .replace('RANA_PASSWORD=', 'RANA_PASSWORD=' + randomBytes(10).toString('hex'));
  writeFileSync('.env', config, { mode: 0o600, flag: 'wx' });
  console.log('Created .env. Open it privately in VS Code for the two local test passwords.');
}
