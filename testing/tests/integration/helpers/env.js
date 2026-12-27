// Loads the repository's .env so lib/db.js connects to the real integration database.
import { fileURLToPath } from 'node:url';

if (!process.env.DATABASE_URL) {
  process.loadEnvFile(fileURLToPath(new URL('../../../../.env', import.meta.url)));
}
