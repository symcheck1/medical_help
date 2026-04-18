const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const db = require('../db/database');

function requireLogin(req, res, next) {
  if (!req.session.user) {
    if (req.path === '/api') {
      return res.status(401).json({ ok: false, error: 'You must be logged in.' });
    }
    return res.redirect('/login');
  }
  next();
}

function loadRules() {
  const filePath = path.join(__dirname, '../data/symptom_rules.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw).rules || [];
}

function evaluateSymptoms(symptoms) {
  const text = String(symptoms || '').trim().toLowerCase();
  const rules = loadRules();

  if (!text) {
    return {
      category: 'Unknown',
      urgency: 'low',
      advice: 'Please enter symptoms.',
      matchedKeywords: []
    };
  }

  let bestRule = null;
  let bestScore = 0;
  let matchedKeywords = [];

  for (const rule of rules) {
    const matches = rule.keywords.filter(keyword => text.includes(keyword.toLowerCase()));
    if (matches.length > bestScore) {
      bestRule = rule;
      bestScore = matches.length;
      matchedKeywords = matches;
    }
  }

  if (!bestRule) {
    return {
      category: 'Unclassified Symptoms',
      urgency: 'medium',
      advice: 'Symptoms are unclear. Consider consulting a healthcare professional for proper evaluation.',
      matchedKeywords: []
    };
  }

  return {
    category: bestRule.category,
    urgency: bestRule.urgency,
    advice: bestRule.advice,
    matchedKeywords
  };
}

router.get('/', requireLogin, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/symptom-checker/index.html'));
});

router.post('/api', requireLogin, (req, res) => {
  const user = req.session.user;
  const symptoms = String(req.body.symptoms || '').trim();

  if (!symptoms) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter symptoms.'
    });
  }

  const evaluation = evaluateSymptoms(symptoms);

  db.prepare(`
    INSERT INTO symptom_checks (user_id, symptoms, result, urgency)
    VALUES (?, ?, ?, ?)
  `).run(
    user.id,
    symptoms,
    `${evaluation.category}: ${evaluation.advice}`,
    evaluation.urgency
  );

  return res.json({
    ok: true,
    category: evaluation.category,
    urgency: evaluation.urgency,
    advice: evaluation.advice,
    matchedKeywords: evaluation.matchedKeywords
  });
});

module.exports = router;
