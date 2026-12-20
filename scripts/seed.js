import { db } from '../server/db.js';
import { seedDemo } from '../server/seed.js';

if (db.prepare('SELECT COUNT(*) n FROM clients').get().n > 0) {
  console.log('The workspace already has clients — refusing to add demo data on top of real data.');
  process.exit(1);
}
seedDemo();
console.log('Demo data loaded. Start the app with: npm start');
