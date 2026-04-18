const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'medical.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

function hash(password) {
  return bcrypt.hashSync(password, 10);
}

const hasUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get().count > 0;
if (!hasUsers) {
  const insertUser = db.prepare(`
    INSERT INTO users (username, password, role, email, full_name)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertUser.run('admin', hash('admin123'), 'admin', 'admin@symcheck.local', 'System Administrator');
  insertUser.run('doctor1', hash('doctor123'), 'doctor', 'doctor1@symcheck.local', 'Dr. Sarah Moyo');
  insertUser.run('patient1', hash('patient123'), 'patient', 'patient1@symcheck.local', 'Tendai Dube');

  const doctor = db.prepare(`SELECT id FROM users WHERE username = 'doctor1'`).get();
  const patientUser = db.prepare(`SELECT id FROM users WHERE username = 'patient1'`).get();

  db.prepare(`
    INSERT INTO patients (
      user_id, date_of_birth, gender, phone, address, medical_history,
      heart_rate, blood_pressure_sys, blood_pressure_dia, blood_oxygen,
      temperature, assigned_doctor_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    patientUser.id,
    '2001-05-14',
    'Female',
    '+263771234567',
    'Harare',
    'No major chronic illness recorded.',
    84,
    118,
    76,
    98,
    36.8,
    doctor.id
  );

  db.prepare(`
    INSERT INTO assessments (patient_id, doctor_id, notes)
    VALUES (
      (SELECT id FROM patients WHERE user_id = ?),
      ?,
      ?
    )
  `).run(patientUser.id, doctor.id, 'Initial review completed. Vital signs within expected range. Continue routine monitoring and use the symptom checker for preliminary guidance when needed.');

  console.log('Local SQLite database created and seeded.');
  console.log('Demo logins: admin/admin123 | doctor1/doctor123 | patient1/patient123');
}

module.exports = db;
