import fs from 'node:fs';
import { env } from './env';
import { seed } from './seedRunner';

async function reset() {
  if (fs.existsSync(env.sqlitePath)) {
    fs.unlinkSync(env.sqlitePath);
  }
  if (fs.existsSync(`${env.sqlitePath}-shm`)) fs.unlinkSync(`${env.sqlitePath}-shm`);
  if (fs.existsSync(`${env.sqlitePath}-wal`)) fs.unlinkSync(`${env.sqlitePath}-wal`);
  await seed(true);
  console.log('Database reset and seeded.');
}

reset().catch((err) => {
  console.error(err);
  process.exit(1);
});
