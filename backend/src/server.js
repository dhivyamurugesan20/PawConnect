import { config } from './config.js';
import { openDatabase } from './db/connection.js';
import { initializeSchema } from './db/schema.js';
import { seedDatabase } from './db/seed.js';
import { ensureUploadDir } from './lib/uploads.js';
import { createApp } from './app.js';

ensureUploadDir(config.uploadDir);

let db;
try {
  db = await openDatabase(config.mysql);
  await initializeSchema(db);

  if (config.seedOnStart) {
    const result = await seedDatabase(db);
    if (result.seeded) {
      console.log('[MySQL] Seeded initial PawConnect data.');
    }
  }
} catch (err) {
  console.error('[MySQL] Failed to initialize database:', err.message);
  console.error(
    `[MySQL] Check MYSQL_HOST=${config.mysql.host}, MYSQL_PORT=${config.mysql.port}, MYSQL_USER=${config.mysql.user}, MYSQL_DATABASE=${config.mysql.database} in backend/.env`
  );
  process.exit(1);
}

const server = createApp({ db, config });

server.listen(config.port, config.host, () => {
  console.log(`PawConnect backend running at http://${config.host}:${config.port}`);
  console.log(`Health check: http://${config.host}:${config.port}/api/health`);
  console.log(`MySQL: ${config.mysql.user}@${config.mysql.host}:${config.mysql.port}/${config.mysql.database}`);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await db.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
