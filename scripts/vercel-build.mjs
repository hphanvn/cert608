import { spawnSync } from 'node:child_process';

function run(cmd, args) {
  const res = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

if (process.env.DATABASE_URL?.trim()) {
  console.info('Applying Drizzle database migrations...');
  run('npm', ['run', 'db:migrate']);
}

run('npm', ['run', 'build']);
