import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("❌ MONGODB_URI is not defined in .env");
}

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const g = global as unknown as { mongoose?: MongooseCache };
const cached: MongooseCache = g.mongoose ?? (g.mongoose = { conn: null, promise: null });

export const connectDB = async () => {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      dbName: "codeschool",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000, // بدل 30 ثانية
      socketTimeoutMS: 30000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null; // مهم: عشان المحاولة الجاية تفتح اتصال جديد
    throw err;
  }
  return cached.conn;
};

export const getDatabase = async () => {
  const conn = await connectDB();
  return conn.connection.db;
};