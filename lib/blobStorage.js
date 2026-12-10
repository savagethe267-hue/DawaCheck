const crypto = require('crypto');

/**
 * Persist an uploaded strip image without relying on ephemeral local disk on Vercel.
 * Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is configured; otherwise stores a compact
 * browser-compressed JPEG/PNG data URL so images survive serverless restarts.
 */
async function storeStripImage(buffer, mimeType = 'image/jpeg') {
  const token = (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
  const extMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif'
  };
  const ext = extMap[mimeType] || 'jpg';

  if (token) {
    try {
      const filename = `dawacheck/strip-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const res = await fetch(`https://blob.vercel-storage.com/${filename}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': mimeType,
          'x-api-version': '7'
        },
        body: buffer
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.url) {
          return data.url;
        }
      }
    } catch (err) {
      console.warn('[DawaCheck Blob Upload fallback]', err.message);
    }
  }

  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

module.exports = {
  storeStripImage
};
