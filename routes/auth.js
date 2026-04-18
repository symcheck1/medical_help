const express = require('express');
const router = express.Router();
const db = require('../db/database');
const bcrypt = require('bcryptjs');

function renderLogin(error = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Login | SymCheck</title>
  <link rel="stylesheet" href="/css/style.css">
  <style>
    body.auth-page {
      min-height: 100vh;
      margin: 0;
      display: grid;
      place-items: center;
      background:
        radial-gradient(circle at top left, rgba(10,143,106,.14), transparent 26%),
        radial-gradient(circle at bottom right, rgba(12,111,115,.10), transparent 22%),
        linear-gradient(180deg, #f4f8f7 0%, #edf5f2 100%);
      font-family: Inter, "Segoe UI", Arial, sans-serif;
      padding: 24px;
    }

    .auth-shell {
      width: 100%;
      max-width: 980px;
      display: grid;
      grid-template-columns: 1.05fr .95fr;
      background: rgba(255,255,255,.94);
      border: 1px solid #d9e6e1;
      border-radius: 28px;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(16,24,40,.12);
      backdrop-filter: blur(10px);
    }

    .auth-brand {
      padding: 42px 38px;
      background:
        radial-gradient(circle at top right, rgba(255,255,255,.18), transparent 24%),
        linear-gradient(135deg, #066d53 0%, #0a8f6a 58%, #0c6f73 100%);
      color: #fff;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .brand-logo {
      width: 84px;
      height: 84px;
      margin-bottom: 18px;
      background: rgba(255,255,255,.12);
      border: 1px solid rgba(255,255,255,.18);
      border-radius: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(8px);
    }

    .brand-logo img {
      width: 54px;
      height: 54px;
      display: block;
    }

    .auth-kicker {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: rgba(255,255,255,.82);
      margin-bottom: 14px;
    }

    .auth-brand h1 {
      font-size: 42px;
      line-height: 1.05;
      margin: 0 0 14px;
      color: #fff;
      letter-spacing: -.03em;
    }

    .auth-brand p {
      max-width: 430px;
      color: rgba(255,255,255,.92);
      font-size: 16px;
      line-height: 1.7;
      margin: 0;
    }

    .auth-side {
      padding: 42px 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(180deg, #ffffff 0%, #f9fcfb 100%);
    }

    .auth-card {
      width: 100%;
      max-width: 390px;
    }

    .auth-card h2 {
      margin: 0 0 8px;
      font-size: 30px;
      letter-spacing: -.03em;
      color: #0f1728;
    }

    .auth-subtitle {
      color: #5f6f82;
      margin-bottom: 22px;
      line-height: 1.6;
    }

    .field {
      margin-bottom: 16px;
    }

    .field label {
      display: block;
      margin-bottom: 8px;
      font-size: 14px;
      font-weight: 700;
      color: #0f1728;
    }

    .field input {
      width: 100%;
      padding: 15px 16px;
      border: 1px solid #c9d9d4;
      border-radius: 14px;
      background: #fff;
      font-size: 15px;
      transition: border-color .2s ease, box-shadow .2s ease;
    }

    .field input:focus {
      outline: none;
      border-color: #0a8f6a;
      box-shadow: 0 0 0 4px rgba(10,143,106,.12);
    }

    .auth-btn {
      width: 100%;
      min-height: 54px;
      border: none;
      border-radius: 14px;
      background: linear-gradient(180deg, #0a8f6a 0%, #066d53 100%);
      color: #fff;
      font-size: 16px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 14px 28px rgba(10,143,106,.20);
      transition: transform .15s ease, opacity .2s ease;
    }

    .auth-btn:hover {
      transform: translateY(-1px);
      opacity: .97;
    }

    .auth-error {
      margin-bottom: 16px;
      padding: 13px 14px;
      border-radius: 14px;
      background: #fee4e2;
      border: 1px solid #f2b8b5;
      color: #b42318;
      font-size: 14px;
      font-weight: 700;
      text-align: center;
    }

    .demo {
      margin-top: 18px;
      font-size: 13px;
      color: #5f6f82;
      line-height: 1.8;
      text-align: center;
    }

    @media (max-width: 920px) {
      .auth-shell {
        grid-template-columns: 1fr;
        max-width: 560px;
      }

      .auth-brand {
        padding: 30px 26px;
      }

      .auth-brand h1 {
        font-size: 32px;
      }

      .auth-side {
        padding: 28px 22px 32px;
      }
    }
  </style>
</head>
<body class="auth-page">
  <div class="auth-shell">
    <section class="auth-brand">
      <div class="brand-logo">
        <img src="/assets/logo.svg" alt="SymCheck logo">
      </div>
      <div class="auth-kicker">Clinical Platform</div>
      <h1>SymCheck Medical Access</h1>
      <p>
        Secure access to symptom triage, patient records, and doctor-patient consultation workflows.
      </p>
    </section>

    <section class="auth-side">
      <div class="auth-card">
        <h2>Sign in</h2>
        <div class="auth-subtitle">
          Enter your credentials to continue.
        </div>

        ${error ? `<div class="auth-error">${error}</div>` : ''}

        <form method="POST" action="/login">
          <div class="field">
            <label for="username">Username</label>
            <input id="username" name="username" autocomplete="username" required>
          </div>

          <div class="field">
            <label for="password">Password</label>
            <input id="password" type="password" name="password" autocomplete="current-password" required>
          </div>

          <button type="submit" class="auth-btn">Sign In</button>
        </form>

        <div class="demo">
          admin / admin123<br>
          doctor1 / doctor123<br>
          patient1 / patient123
        </div>
      </div>
    </section>
  </div>
</body>
</html>`;
}

router.get('/login', (req, res) => {
  res.send(renderLogin());
});

router.post('/login', (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '').trim();

  const user = db.prepare(`
    SELECT * FROM users
    WHERE username = ?
  `).get(username);

  if (!user) {
    return res.status(401).send(renderLogin('Invalid username or password.'));
  }

  const passwordOk = bcrypt.compareSync(password, user.password);

  if (!passwordOk) {
    return res.status(401).send(renderLogin('Invalid username or password.'));
  }

  req.session.user = {
    id: user.id,
    username: user.username,
    role: user.role
  };

  if (user.role === 'admin') return res.redirect('/admin');
  if (user.role === 'doctor') return res.redirect('/doctor');
  if (user.role === 'patient') return res.redirect('/patient');

  return res.redirect('/');
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;
