const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const patientRoutes = require('./routes/patient');
const doctorRoutes = require('./routes/doctor');
const chatRoutes = require('./routes/chat');
const symptomRoutes = require('./routes/symptom');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || 'medical_help_secret',
  resave: false,
  saveUninitialized: false
}));

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }

  if (req.session.user.role === 'admin') {
    return res.redirect('/admin');
  }

  if (req.session.user.role === 'doctor') {
    return res.redirect('/doctor');
  }

  if (req.session.user.role === 'patient') {
    return res.redirect('/patient');
  }

  return res.redirect('/login');
});

app.use('/', authRoutes);
app.use('/admin', adminRoutes);
app.use('/patient', patientRoutes);
app.use('/doctor', doctorRoutes);
app.use('/chat', chatRoutes);
app.use('/symptom-checker', symptomRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
