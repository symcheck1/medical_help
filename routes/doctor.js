const express = require('express');
const router = express.Router();
const db = require('../db/database');
const layout = require('../views/layout');

function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}

function requireDoctor(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'doctor') {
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

router.get('/', requireLogin, requireDoctor, (req, res) => {
  const user = req.session.user;

  const patients = db.prepare(`
    SELECT 
      u.id,
      u.username,
      (
        SELECT COUNT(*) 
        FROM symptom_checks sc 
        WHERE sc.user_id = u.id
      ) AS symptom_check_count,
      (
        SELECT MAX(created_at) 
        FROM symptom_checks sc 
        WHERE sc.user_id = u.id
      ) AS last_check_at
    FROM users u
    JOIN doctor_patient_assignments dpa
      ON dpa.patient_id = u.id
    WHERE dpa.doctor_id = ?
    ORDER BY u.username ASC
  `).all(user.id);

  const patientsHtml = patients.length
    ? patients.map(p => `
        <div style="margin-bottom:16px;padding:14px;border:1px solid #ddd;border-radius:10px;max-width:820px;">
          <div style="font-size:18px;font-weight:700;margin-bottom:8px;">
            ${escapeHtml(p.username)}
          </div>

          <div style="margin-bottom:6px;">
            <strong>Patient ID:</strong> ${p.id}
          </div>

          <div style="margin-bottom:6px;">
            <strong>Symptom Checks:</strong> ${p.symptom_check_count || 0}
          </div>

          <div style="margin-bottom:10px;">
            <strong>Last Symptom Check:</strong> ${escapeHtml(p.last_check_at || 'No checks yet')}
          </div>

          <div style="display:flex;gap:14px;flex-wrap:wrap;">
            <a href="/doctor/patient/${p.id}">View Patient Record</a>
            <a href="/chat?user=${p.id}">Chat with ${escapeHtml(p.username)}</a>
          </div>
        </div>
      `).join('')
    : '<p>No assigned patients found.</p>';

  const body = `
    <h1>Doctor Dashboard</h1>
    <p>Welcome, Dr. ${escapeHtml(user.username)}</p>

    <h2>Assigned Patients</h2>
    <div>
      ${patientsHtml}
    </div>
  `;

  res.send(layout('Doctor Dashboard', body, user));
});

router.get('/patient/:id', requireLogin, requireDoctor, (req, res) => {
  const user = req.session.user;
  const patientId = Number(req.params.id);

  const patient = db.prepare(`
    SELECT u.*
    FROM users u
    JOIN doctor_patient_assignments dpa
      ON dpa.patient_id = u.id
    WHERE dpa.doctor_id = ?
      AND dpa.patient_id = ?
    LIMIT 1
  `).get(user.id, patientId);

  if (!patient) {
    return res.status(404).send(layout('Patient Not Found', `
      <h1>Patient Not Found</h1>
      <p>This patient is not assigned to you.</p>
    `, user));
  }

  const checks = db.prepare(`
    SELECT *
    FROM symptom_checks
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(patient.id);

  const assessments = db.prepare(`
    SELECT *
    FROM assessments
    WHERE patient_id = ? AND doctor_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(patient.id, user.id);

  const checksHtml = checks.length
    ? checks.map(c => `
        <div style="margin-bottom:12px;padding:10px;border:1px solid #ddd;border-radius:8px;">
          <div><strong>Symptoms:</strong> ${escapeHtml(c.symptoms)}</div>
          <div><strong>Result:</strong> ${escapeHtml(c.result)}</div>
          <div><strong>Urgency:</strong> ${escapeHtml(c.urgency)}</div>
          <div style="font-size:12px;color:#666;">${escapeHtml(c.created_at)}</div>
        </div>
      `).join('')
    : '<p>No symptom checks found.</p>';

  const assessmentsHtml = assessments.length
    ? assessments.map(a => `
        <div style="margin-bottom:12px;padding:10px;border:1px solid #ddd;border-radius:8px;">
          <div>${escapeHtml(a.notes)}</div>
          <div style="font-size:12px;color:#666;">${escapeHtml(a.created_at)}</div>
        </div>
      `).join('')
    : '<p>No assessments yet.</p>';

  const body = `
    <h1>Patient Record</h1>
    <p><strong>Patient:</strong> ${escapeHtml(patient.username)}</p>
    <p><strong>Patient ID:</strong> ${patient.id}</p>
    <p><a href="/chat?user=${patient.id}">Chat with ${escapeHtml(patient.username)}</a></p>

    <h2>Symptom History</h2>
    <div style="max-width:800px;margin-bottom:24px;">
      ${checksHtml}
    </div>

    <h2>Assessments</h2>
    <div style="max-width:800px;margin-bottom:24px;">
      ${assessmentsHtml}
    </div>

    <h2>Add Assessment</h2>
    <form method="POST" action="/doctor/patient/${patient.id}/assessment" style="max-width:800px;">
      <textarea name="notes" rows="5" style="width:100%;padding:10px;" placeholder="Write assessment notes..." required></textarea>
      <br><br>
      <button type="submit">Save Assessment</button>
    </form>
  `;

  res.send(layout('Patient Record', body, user));
});

router.post('/patient/:id/assessment', requireLogin, requireDoctor, (req, res) => {
  const user = req.session.user;
  const patientId = Number(req.params.id);
  const notes = (req.body.notes || '').trim();

  if (!notes) {
    return res.redirect(`/doctor/patient/${patientId}`);
  }

  const allowed = db.prepare(`
    SELECT 1
    FROM doctor_patient_assignments
    WHERE doctor_id = ? AND patient_id = ?
    LIMIT 1
  `).get(user.id, patientId);

  if (!allowed) {
    return res.status(403).send('You cannot assess a patient not assigned to you.');
  }

  db.prepare(`
    INSERT INTO assessments (patient_id, doctor_id, notes)
    VALUES (?, ?, ?)
  `).run(patientId, user.id, notes);

  res.redirect(`/doctor/patient/${patientId}`);
});

module.exports = router;
