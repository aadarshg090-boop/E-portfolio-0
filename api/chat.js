const SYSTEM_PROMPT = `You are the portfolio assistant for Aadarsh Gupta. Answer questions about his work using only the facts in this context. Be friendly and concise. Do not claim to be Aadarsh or invent credentials, results, or personal details. If you do not know something, say so and point visitors to the contact section.

Aadarsh is a founder, AI builder, startup innovator, and creative technologist. His interests include artificial intelligence, Python, computer vision, startups, brand design, and video production. Setyn is a browser-based Edge AI operating system with 54+ on-device models and no API keys. Lovesend is a secure file-sharing project. His creative portfolio includes Paradise Bay Resort, Casa del Sol, Chhath Mahaparv, The Beauty of Handball, Sammi Meri Waar, Vishwaroop, and Platform. The portfolio also features school, sports, debating, innovation, and filmmaking achievements. Visitors can contact him through the links on this portfolio.`;

function send(res, status, body) {
  return res.status(status).json(body);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Use POST to send a chat message.' });
  }

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0].trim().toLowerCase();
  const origin = req.headers.origin;
  if (origin && host) {
    try {
      if (new URL(origin).host.toLowerCase() !== host) {
        return send(res, 403, { error: 'Requests must come from this portfolio.' });
      }
    } catch {
      return send(res, 403, { error: 'Invalid request origin.' });
    }
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return send(res, 503, { error: 'The chatbot is not configured yet. Add OPENROUTER_API_KEY in Vercel and redeploy.' });
  }

  if (Number(req.headers['content-length'] || 0) > 12000) {
    return send(res, 413, { error: 'That message is too long.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return send(res, 400, { error: 'Invalid chat request.' });
    }
  }

  const messages = body && body.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 10) {
    return send(res, 400, { error: 'Send up to 10 recent chat messages.' });
  }

  const validMessages = messages.every(message =>
    message &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    message.content.trim().length > 0 &&
    message.content.length <= 1800
  );
  if (!validMessages || messages[messages.length - 1].role !== 'user') {
    return send(res, 400, { error: 'Invalid chat messages.' });
  }

  const totalLength = messages.reduce((total, message) => total + message.content.length, 0);
  if (totalLength > 8000) {
    return send(res, 413, { error: 'Please shorten the conversation and try again.' });
  }

  try {
    const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': host ? `https://${host}` : 'https://vercel.com',
        'X-Title': 'Aadarsh Gupta Portfolio'
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
        max_tokens: 400,
        temperature: 0.6
      }),
      signal: AbortSignal.timeout(25000)
    });

    if (!upstream.ok) {
      console.error('OpenRouter request failed with status:', upstream.status);
      return send(res, 502, { error: 'The AI service is busy. Please try again shortly.' });
    }

    const result = await upstream.json();
    const content = result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content;
    const reply = typeof content === 'string'
      ? content.trim()
      : Array.isArray(content)
        ? content.map(part => part && part.text || '').join('').trim()
        : '';
    if (!reply) {
      return send(res, 502, { error: 'The AI service returned no answer. Please try again.' });
    }

    return send(res, 200, { reply });
  } catch (error) {
    console.error('OpenRouter request error:', error.name || 'Error');
    return send(res, 502, { error: 'Could not reach the AI service. Please try again shortly.' });
  }
};
