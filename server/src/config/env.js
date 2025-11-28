// src/config/env.js
import dotenv from 'dotenv';

dotenv.config();

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: process.env.PORT || '5000',
  MONGODB_URI: process.env.MONGODB_URI || '',
  JWT_SECRET: process.env.JWT_SECRET || 'replace_me',
  JWT_EXPIRES: process.env.JWT_EXPIRES || '7d',
  // Object storage (R2/S3) – fill later
  S3_ENDPOINT: process.env.S3_ENDPOINT || '',
  S3_REGION: process.env.S3_REGION || '',
  S3_BUCKET: process.env.S3_BUCKET || '',
  S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID || '',
  S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY || '',
  // AI
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  // Pinecone (optional for MVP)
  PINECONE_API_KEY: process.env.PINECONE_API_KEY || '',
  PINECONE_INDEX: process.env.PINECONE_INDEX || '',
};

// tiny sanity check so you don’t start with an empty URI
if (!env.MONGODB_URI) {
  console.warn('[env] MONGODB_URI is empty. Set it in .env before running.');
}

export default env;