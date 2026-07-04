// Netlify serverless function: converts HEIC/HEIF photos to JPEG server-side.
//
// The browser-side heic2any library uses an old, limited libheif build that fails
// on many real iPhone photos (Portrait mode depth data, HDR, etc. — the exact
// "ERR_LIBHEIF format not supported" error). This function uses heic-convert,
// a more capable, actively-maintained decoder, running in Node where it doesn't
// need a browser at all. This fixes conversion reliably rather than working around
// the browser library's gaps.

const convert = require('heic-convert');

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

  let payload;
  try {
    payload = JSON.parse(event.body);
  } catch (e) {
    return { statusCode: 400, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  if (!payload.base64) {
    return { statusCode: 400, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'Missing base64 field' }) };
  }

  try {
    const inputBuffer = Buffer.from(payload.base64, 'base64');
    const outputBuffer = await convert({
      buffer: inputBuffer,
      format: 'JPEG',
      quality: 0.9
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ jpegBase64: outputBuffer.toString('base64') })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'HEIC conversion failed on the server: ' + err.message })
    };
  }
};
