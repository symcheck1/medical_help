const express = require('express');
const router  = express.Router();
const db      = require('../db/database');
const layout  = require('../views/layout');

function requirePatient(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'patient') return res.redirect('/login');
  next();
}
router.use(requirePatient);

router.get('/', (req, res) => {
  const uid = req.session.user.id;
  const patient = db.prepare(`
    SELECT p.*, u.full_name, u.email, d.full_name as dname, d.id as did
    FROM patients p
    JOIN users u ON p.user_id = u.id
    LEFT JOIN users d ON p.assigned_doctor_id = d.id
    WHERE p.user_id = ?
  `).get(uid);

  const alerts = [];
  if (patient) {
    if (patient.heart_rate && (patient.heart_rate < 60 || patient.heart_rate > 100)) {
      alerts.push(`Heart rate (${patient.heart_rate} bpm) is outside the expected range (60-100).`);
    }
    if (patient.blood_oxygen && patient.blood_oxygen < 95) {
      alerts.push(`Blood oxygen (${patient.blood_oxygen}%) is below the expected range (95% or higher).`);
    }
    if (patient.temperature && (patient.temperature < 36.1 || patient.temperature > 37.2)) {
      alerts.push(`Temperature (${patient.temperature}°C) is outside the expected range (36.1-37.2°C).`);
    }
  }

  const alertHtml = alerts.map(a => `<div class="alert alert-danger"><strong>Alert:</strong> ${a}</div>`).join('');

  const assessments = patient ? db.prepare(`
    SELECT a.*, u.full_name as dname
    FROM assessments a
    JOIN users u ON a.doctor_id = u.id
    WHERE a.patient_id = ?
    ORDER BY a.created_at DESC
    LIMIT 5
  `).all(patient.id) : [];

  function vitalClass(val, low, high) {
    return (val && (val < low || val > high)) ? 'alert-vital' : '';
  }

  const vitals = patient ? `
    <div class="vitals-grid">
      <div class="vital-card ${vitalClass(patient.heart_rate, 60, 100)}"><div class="vital-value">${patient.heart_rate || ''}</div><div class="vital-label">Heart Rate (bpm)</div></div>
      <div class="vital-card"><div class="vital-value">${patient.blood_pressure_sys || ''}/${patient.blood_pressure_dia || ''}</div><div class="vital-label">Blood Pressure</div></div>
      <div class="vital-card ${vitalClass(patient.blood_oxygen, 95, 100)}"><div class="vital-value">${patient.blood_oxygen || ''}%</div><div class="vital-label">Blood Oxygen</div></div>
      <div class="vital-card ${vitalClass(patient.temperature, 36.1, 37.2)}"><div class="vital-value">${patient.temperature || ''}°C</div><div class="vital-label">Temperature</div></div>
    </div>
    ${patient.dname ? `<p style="margin-top:1rem;font-size:0.85rem;color:var(--slate-500)">Assigned doctor: <strong>${patient.dname}</strong></p>` : ''}` :
    '<div class="alert alert-info">Patient profile not set up yet.</div>';

  const assessmentList = assessments.map(a => `
    <div style="padding:0.75rem 0;border-bottom:1px solid var(--slate-100)">
      <div style="font-size:0.75rem;color:var(--slate-500)">${a.dname} • ${a.created_at}</div>
      <p style="font-size:0.9rem;margin-top:4px">${a.notes.replace(/\n/g, '<br>')}</p>
    </div>`).join('');

  res.send(layout('My Dashboard', `
    <h2 style="margin-bottom:1.5rem">Hello, ${req.session.user.full_name}</h2>
    ${alertHtml}
    ${patient ? `<div class="card"><div class="card-title">My Vital Signs</div>${vitals}</div>` : ''}
    ${assessments.length ? `<div class="card"><div class="card-title">My Doctor Assessments</div>${assessmentList}</div>` : ''}
    <div class="card" style="text-align:center;padding:2rem">
      <h3 style="margin-bottom:0.5rem">Check Your Symptoms</h3>
      <p style="color:var(--slate-500);font-size:0.875rem;margin-bottom:1rem">Use the rule-based checker for preliminary health guidance.</p>
      <a href="/symptom-checker" class="btn btn-primary">Open Symptom Checker</a>
      ${patient && patient.did ? `<a href="/chat?with=${patient.did}" class="btn btn-outline" style="margin-left:0.5rem">Chat with Doctor</a>` : ''}
    </div>`, req.session.user));
});

module.exports = router;
