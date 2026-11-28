import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed } from './seed-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = path.join(__dirname, 'data', 'db.json');

let data = null;

/** Returns the in-memory database, creating + seeding it on first use. */
export function db() {
  if (data) return data;

  if (fs.existsSync(DB_PATH)) {
    try {
      data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch {
      data = buildSeed();
      persist();
    }
  } else {
    data = buildSeed();
    persist();
  }
  return data;
}

/** Persist current state to disk (atomic write). */
export function save() {
  persist();
}

function persist() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const payload = JSON.stringify(data, null, 2);
  const tmp = `${DB_PATH}.tmp`;

  try {
    fs.writeFileSync(tmp, payload);
    fs.renameSync(tmp, DB_PATH);
  } catch {
    // OneDrive / antivirus can briefly lock the target — fall back to a direct write.
    fs.writeFileSync(DB_PATH, payload);
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* ignore leftover temp file */
    }
  }
}

/** Wipe and rebuild the demo database. */
export function resetDb() {
  data = buildSeed();
  persist();
  return data;
}

export function nextId(collection) {
  const items = db()[collection] || [];
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}
