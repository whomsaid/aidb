/**
 * Simple migration runner: executes every .sql file in database/migrations
 * in filename order. Intended for initial setup / CI; for a growing team,
 * swap in a tracked-migrations table (e.g. a `migrations_log` table) later.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

async function migrate() {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\``);
  await connection.changeUser({ database: env.db.database });

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    // eslint-disable-next-line no-console
    console.log(`Running migration: ${file}`);
    await connection.query(sql);
  }

  await connection.end();
  // eslint-disable-next-line no-console
  console.log('All migrations completed.');
}

migrate().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Migration failed:', err);
  process.exit(1);
});
