import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri) throw new Error('MONGODB_URI is required when DATABASE_ENABLED=true');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, dbName: process.env.MONGODB_DB || undefined });
  console.log('Connected to MongoDB');
  return mongoose.connection.db.collection('arcade_state');
}
