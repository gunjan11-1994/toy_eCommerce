// Cached MongoDB connection — reused across serverless invocations on Vercel.
import mongoose from "mongoose";

let cached = globalThis.__mongoose ?? (globalThis.__mongoose = { conn: null, promise: null });

export default async function connectDB() {
  if (cached.conn) return cached.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI environment variable is not set");
  cached.promise ??= mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || "toys_eCommerce",
    bufferCommands: false,
  });
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}
