import { handleAiRequest } from './_lib/gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }

  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const clientId = forwarded || req.socket?.remoteAddress || 'anon';

  const { status, json } = await handleAiRequest(body, clientId);
  return res.status(status).json(json);
}
