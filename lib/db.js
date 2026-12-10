const mongoose = require('mongoose');

const cached = global._mongoose || (global._mongoose = { conn: null, promise: null });

function isDatabaseConfigured() {
  return Boolean((process.env.MONGODB_URI || '').trim());
}

/**
 * Reuse a cached Mongoose connection across serverless invocations (Section 11.6).
 */
async function connectDB() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

module.exports = {
  connectDB,
  isDatabaseConfigured
};
