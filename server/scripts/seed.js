// Seeds one admin, one staff, two students and a few equipment items.
const bcrypt = require('bcrypt');
const { pool } = require('../src/db');
const { redis } = require('../src/cache');

const USERS = [
  { name: 'Admin User', email: 'admin@cui.edu.pk', password: 'admin123', role: 'admin' },
  { name: 'Staff User', email: 'staff@cui.edu.pk', password: 'staff123', role: 'staff' },
  { name: 'Student A', email: 'studentA@cui.edu.pk', password: 'student123', role: 'student' },
  { name: 'Student B', email: 'studentB@cui.edu.pk', password: 'student123', role: 'student' },
  // Lab final accounts: /api/v1/auth/login accepts the part before "@" as the username
  { name: 'Student One', email: 'student1@cui.edu.pk', password: 'pass1234', role: 'student' },
  { name: 'Staff One', email: 'staff1@cui.edu.pk', password: 'pass1234', role: 'staff' },
];

const EQUIPMENT = [
  { name: 'Arduino Uno Kit', description: 'Arduino Uno R3 with breadboard and sensors', category: 'Electronics', qty: 10 },
  { name: 'Digital Oscilloscope', description: '100MHz 2-channel oscilloscope', category: 'Electronics', qty: 3 },
  { name: 'Raspberry Pi 4', description: '4GB model with case and SD card', category: 'Computing', qty: 5 },
  { name: 'Digital Multimeter', description: 'Auto-ranging multimeter', category: 'Measurement', qty: 8 },
  { name: 'VR Headset', description: 'Meta Quest 3 for the HCI lab', category: 'Computing', qty: 2 },
  { name: 'Logic Analyzer', description: '8-channel USB logic analyzer', category: 'Electronics', qty: 4 },
  { name: 'Soldering Station', description: 'Temperature controlled soldering iron', category: 'Electronics', qty: 6 },
  { name: 'DSLR Camera', description: 'Camera with 18-55mm lens', category: 'Media', qty: 2 },
  { name: '3D Printer', description: 'FDM printer, PLA filament', category: 'Fabrication', qty: 1 },
  { name: 'Network Switch', description: '24-port managed switch', category: 'Networking', qty: 3 },
  { name: 'Bench Power Supply', description: '0-30V adjustable DC supply', category: 'Electronics', qty: 5 },
];

(async () => {
  await pool.query('TRUNCATE loans, equipment, users RESTART IDENTITY CASCADE');
  for (const u of USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)', [u.name, u.email.toLowerCase(), hash, u.role]);
  }
  for (const e of EQUIPMENT) {
    await pool.query(
      'INSERT INTO equipment(name,description,category,total_qty,available_qty) VALUES($1,$2,$3,$4,$4)',
      [e.name, e.description, e.category, e.qty]
    );
  }
  try { await redis.incr('eq:list:version'); } catch (_) { /* redis optional */ }
  console.log('Seeded users:');
  USERS.forEach((u) => console.log(`  ${u.role.padEnd(7)} ${u.email} / ${u.password}`));
  console.log(`Seeded ${EQUIPMENT.length} equipment items.`);
  await pool.end();
  redis.disconnect();
})().catch((e) => {
  console.error('Seed failed:', e.message);
  process.exit(1);
});
