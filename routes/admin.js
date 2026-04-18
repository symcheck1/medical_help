const express = require('express');
const router = express.Router();
const db = require('../db/database');
const layout = require('../views/layout');

function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).send('Access denied.');
  }
  next();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

router.get('/', requireLogin, requireAdmin, (req, res) => {
  const counts = {
    users: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
    doctors: db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'doctor'").get().c,
    patients: db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'patient'").get().c
  };

  res.send(layout('Admin Dashboard', `
    <h1>Admin Dashboard</h1>
    <p><strong>Total users:</strong> ${counts.users}</p>
    <p><strong>Doctors:</strong> ${counts.doctors}</p>
    <p><strong>Patients:</strong> ${counts.patients}</p>
    <p><a href="/admin/users">Manage Users</a></p>
    <p><a href="/admin/assignments">Manage Assignments</a></p>
  `, req.session.user));
});

router.get('/users', requireLogin, requireAdmin, (req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY id ASC').all();

  const rows = users.map(u => `
    <tr>
      <td>${u.id}</td>
      <td>${escapeHtml(u.username)}</td>
      <td>${escapeHtml(u.role)}</td>
    </tr>
  `).join('');

  res.send(layout('Users', `
    <h1>Users</h1>
    <table border="1" cellpadding="8" cellspacing="0">
      <thead>
        <tr><th>ID</th><th>Username</th><th>Role</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p><a href="/admin/assignments">Go to Assignments</a></p>
  `, req.session.user));
});

router.get('/assignments', requireLogin, requireAdmin, (req, res) => {
  const doctors = db.prepare("SELECT id, username FROM users WHERE role = 'doctor' ORDER BY username ASC").all();
  const patients = db.prepare("SELECT id, username FROM users WHERE role = 'patient' ORDER BY username ASC").all();

  const assignments = db.prepare(`
    SELECT dpa.id, d.username AS doctor, p.username AS patient
    FROM doctor_patient_assignments dpa
    JOIN users d ON d.id = dpa.doctor_id
    JOIN users p ON p.id = dpa.patient_id
    ORDER BY d.username ASC, p.username ASC
  `).all();

  const doctorOptions = doctors.map(d => `<option value="${d.id}">${escapeHtml(d.username)}</option>`).join('');
  const patientOptions = patients.map(p => `<option value="${p.id}">${escapeHtml(p.username)}</option>`).join('');

  const assignmentRows = assignments.length
    ? assignments.map(a => `
        <tr>
          <td>${a.id}</td>
          <td>${escapeHtml(a.doctor)}</td>
          <td>${escapeHtml(a.patient)}</td>
          <td>
            <form method="POST" action="/admin/assignments/delete" style="display:inline;">
              <input type="hidden" name="id" value="${a.id}">
              <button type="submit">Remove</button>
            </form>
          </td>
        </tr>
      `).join('')
    : '<tr><td colspan="4">No assignments yet.</td></tr>';

  res.send(layout('Assignments', `
    <h1>Doctor-Patient Assignments</h1>

    <h2>Create Assignment</h2>
    <form method="POST" action="/admin/assignments">
      <label>Doctor:</label><br>
      <select name="doctor_id" required>${doctorOptions}</select><br><br>

      <label>Patient:</label><br>
      <select name="patient_id" required>${patientOptions}</select><br><br>

      <button type="submit">Assign</button>
    </form>

    <h2 style="margin-top:30px;">Current Assignments</h2>
    <table border="1" cellpadding="8" cellspacing="0">
      <thead>
        <tr><th>ID</th><th>Doctor</th><th>Patient</th><th>Action</th></tr>
      </thead>
      <tbody>${assignmentRows}</tbody>
    </table>
  `, req.session.user));
});

router.post('/assignments', requireLogin, requireAdmin, (req, res) => {
  const doctorId = Number(req.body.doctor_id);
  const patientId = Number(req.body.patient_id);

  if (!doctorId || !patientId) {
    return res.redirect('/admin/assignments');
  }

  db.prepare(`
    INSERT OR IGNORE INTO doctor_patient_assignments (doctor_id, patient_id)
    VALUES (?, ?)
  `).run(doctorId, patientId);

  res.redirect('/admin/assignments');
});

router.post('/assignments/delete', requireLogin, requireAdmin, (req, res) => {
  const id = Number(req.body.id);

  if (id) {
    db.prepare('DELETE FROM doctor_patient_assignments WHERE id = ?').run(id);
  }

  res.redirect('/admin/assignments');
});

module.exports = router;
