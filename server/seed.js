import { resetDb, DB_PATH } from './db.js';

resetDb();
console.log(`✅ Laziz Restaurant database seeded at ${DB_PATH}`);
console.log('   Demo logins: admin@laziz.com / admin123 · manager@laziz.com / manager123 · waiter@laziz.com / waiter123');
