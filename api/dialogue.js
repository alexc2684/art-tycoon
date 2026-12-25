'use strict';

const service = require('../server/dialogue-service.cjs');

module.exports = async function dialogueHandler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method_not_allowed', reason: 'Use POST.' }); return; }
  if (process.env.NODE_ENV === 'production' && process.env.DIALOGUE_PRODUCTION !== '1') {
    res.status(200).json({fallback:true,reason:'not_configured'}); return;
  }
  try {
    const origin = req.headers && req.headers.origin;
    const host = req.headers && (req.headers.host || req.headers.Host);
    if (origin && (!host || new URL(origin).host !== host)) { res.status(403).json({ error: 'forbidden', reason: 'Origin does not match host.' }); return; }
  } catch (_) { res.status(403).json({ error: 'forbidden', reason: 'Invalid origin.' }); return; }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const out = await service.dialogue(body, { rateKey: req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'anonymous' });
    res.status(200).json(out);
  } catch (error) {
    res.status(error.status || 400).json({ error: error.code || 'dialogue_error', reason: error.message || 'Dialogue unavailable.' });
  }
};
