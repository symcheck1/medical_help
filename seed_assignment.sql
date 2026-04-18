INSERT OR IGNORE INTO doctor_patient_assignments (doctor_id, patient_id)
SELECT d.id, p.id
FROM users d, users p
WHERE d.role = 'doctor'
  AND p.role = 'patient'
LIMIT 1;
