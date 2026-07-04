// Netlify serverless function: proxies requests from the tool to Google's Gemini API
// (free tier — no credit card required at console.ai.google.dev / aistudio.google.com).
//
// The tool's front-end code still sends an Anthropic-shaped request body
// (model/max_tokens/messages with a base64 image + text). This function translates
// that into Gemini's request shape, calls Gemini, then translates the response back
// into the same {content:[{type:'text', text:'...'}]} shape the front-end already
// knows how to parse — so index.html needed zero changes to switch providers.
//
// Your GEMINI_API_KEY lives here as a server-side environment variable — it never
// reaches the browser.

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      },
      body: ''
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Server is missing GEMINI_API_KEY. Add it in Netlify: Site settings > Environment variables. Get a free key at aistudio.google.com/app/apikey' })
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body);
  } catch (e) {
    return { statusCode: 400, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  try {
    // Translate the Anthropic-shaped message into Gemini's "contents/parts" shape.
    const anthropicMessage = payload.messages && payload.messages[0];
    const contentBlocks = (anthropicMessage && anthropicMessage.content) || [];
    const parts = contentBlocks.map(block => {
      if (block.type === 'image') {
        return { inline_data: { mime_type: block.source.media_type, data: block.source.data } };
      }
      if (block.type === 'text') {
        return { text: block.text };
      }
      return null;
    }).filter(Boolean);

    const geminiBody = {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        maxOutputTokens: payload.max_tokens || 1000,
        temperature: 0.4
      }
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(geminiBody)
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: (data.error && data.error.message) || 'Gemini API error' })
      };
    }

    // Translate Gemini's response back into the Anthropic-shaped {content:[...]} the tool expects.
    const candidate = data.candidates && data.candidates[0];
    const textPart = candidate && candidate.content && candidate.content.parts && candidate.content.parts.find(p => p.text);
    const text = textPart ? textPart.text : '';

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ content: [{ type: 'text', text }] })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: err.message })
    };
  }
};
