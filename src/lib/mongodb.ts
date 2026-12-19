import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("❌ MONGODB_URI is not defined in .env");
}

if (!(global as any).mongoose) {
  (global as any).mongoose = { conn: null, promise: null };
}
const cached = (global as any).mongoose;

export const connectDB = async (): Promise<any> => {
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
    cached.promise = null; // عشان المحاولة الجاية تفتح اتصال جديد
    throw err;
  }
  return cached.conn;
};

export const getDatabase = async (): Promise<any> => {
  const conn = await connectDB();
  return conn.connection.db;
};