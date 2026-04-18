const express = require('express');
const router = express.Router();
const db = require('../db/database');
const layout = require('../views/layout');

function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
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

function findChatPartner(user, requestedUserId = null) {
  if (user.role === 'patient') {
    return db.prepare(`
      SELECT u.*
      FROM users u
      JOIN doctor_patient_assignments dpa
        ON dpa.doctor_id = u.id
      WHERE dpa.patient_id = ?
      LIMIT 1
    `).get(user.id);
  }

  if (user.role === 'doctor') {
    if (requestedUserId) {
      return db.prepare(`
        SELECT u.*
        FROM users u
        JOIN doctor_patient_assignments dpa
          ON dpa.patient_id = u.id
        WHERE dpa.doctor_id = ?
          AND dpa.patient_id = ?
        LIMIT 1
      `).get(user.id, requestedUserId);
    }

    return db.prepare(`
      SELECT u.*
      FROM users u
      JOIN doctor_patient_assignments dpa
        ON dpa.patient_id = u.id
      WHERE dpa.doctor_id = ?
      ORDER BY u.username ASC
      LIMIT 1
    `).get(user.id);
  }

  return null;
}

router.get('/', requireLogin, (req, res) => {
  const user = req.session.user;
  const requestedUserId = req.query.user ? Number(req.query.user) : null;
  const otherUser = findChatPartner(user, requestedUserId);

  if (!otherUser) {
    return res.send(layout('Chat', `
      <h1>Chat</h1>
      <p>No assigned chat partner found.</p>
    `, user));
  }

  const messages = db.prepare(`
    SELECT *
    FROM messages
    WHERE (sender_id = ? AND receiver_id = ?)
       OR (sender_id = ? AND receiver_id = ?)
    ORDER BY sent_at ASC, id ASC
  `).all(user.id, otherUser.id, otherUser.id, user.id);

  const messagesHtml = messages.length
    ? messages.map(msg => `
        <div style="margin-bottom:12px;padding:10px;border:1px solid #ddd;border-radius:8px;">
          <div style="font-weight:600;margin-bottom:4px;">
            ${msg.sender_id === user.id ? 'You' : escapeHtml(otherUser.username)}
          </div>
          <div style="margin-bottom:4px;">${escapeHtml(msg.message)}</div>
          <div style="font-size:12px;color:#666;">${escapeHtml(msg.sent_at)}</div>
        </div>
      `).join('')
    : '<p>No messages yet.</p>';

  const body = `
    <h1>Chat</h1>
    <p><strong>Talking to:</strong> ${escapeHtml(otherUser.username)}</p>

    <div style="max-width:800px;margin-bottom:20px;">
      ${messagesHtml}
    </div>

    <form method="POST" action="/chat/send${user.role === 'doctor' ? `?user=${otherUser.id}` : ''}" style="max-width:800px;">
      <div style="margin-bottom:10px;">
        <textarea
          name="message"
          rows="4"
          style="width:100%;padding:10px;"
          placeholder="Type your message..."
          required
        ></textarea>
      </div>
      <button type="submit">Send</button>
    </form>
  `;

  res.send(layout('Chat', body, user));
});

router.post('/send', requireLogin, (req, res) => {
  const user = req.session.user;
  const requestedUserId = req.query.user ? Number(req.query.user) : null;
  const message = (req.body.message || '').trim();

  if (!message) {
    return res.redirect(requestedUserId ? `/chat?user=${requestedUserId}` : '/chat');
  }

  const otherUser = findChatPartner(user, requestedUserId);

  if (!otherUser) {
    return res.send(layout('Chat', `
      <h1>Chat</h1>
      <p>No assigned chat partner found.</p>
    `, user));
  }

  db.prepare(`
    INSERT INTO messages (sender_id, receiver_id, message)
    VALUES (?, ?, ?)
  `).run(user.id, otherUser.id, message);

  res.redirect(user.role === 'doctor' ? `/chat?user=${otherUser.id}` : '/chat');
});

module.exports = router;
