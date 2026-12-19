// Express API backed by MongoDB. Mirrors the json-server REST shape the
// frontend was written against: GET/POST /:collection, GET/PATCH/PUT/DELETE /:collection/:id,
// with ?field=value filters, plus JWT login at POST /login.
import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import connectDB from "./config/db.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-only-secret-change-me";

const COLLECTIONS = new Set([
  "toys", "categories", "cart", "wishlists", "orders", "billingAddresses", "Registration",
]);

const app = express();
app.use(cors());
app.use(express.json());

// Everything is mounted under /api (Vercel and the Vite dev proxy both send /api/*).
const router = express.Router();

router.use(async (_req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("DB connection error:", err);
    res.status(500).json({ message: "Database connection failed" });
  }
});

const col = (name) => mongoose.connection.db.collection(name);

// json-server compares query values loosely, so match both string and number forms.
function valueMatch(v) {
  const n = Number(v);
  if (v === "true" || v === "false") return { $in: [v === "true", v] };
  return v !== "" && !Number.isNaN(n) ? { $in: [v, n] } : v;
}

function clean(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return { ...rest, id: rest.id ?? String(_id) };
}

function idFilter(id) {
  const or = [{ id }, { id: Number(id) }];
  if (mongoose.isValidObjectId(id)) or.push({ _id: new mongoose.Types.ObjectId(id) });
  return { $or: or };
}

// ---------- Auth ----------
router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) return res.status(400).json({ message: "Username and password required" });
  const user = await col("Registration").findOne({ username, password });
  if (!user) return res.status(401).json({ message: "Wrong username or password" });
  const u = clean(user);
  const token = jwt.sign({ sub: u.id, username: u.username }, JWT_SECRET, { expiresIn: "1h" });
  res.json({ token, user: { id: u.id, username: u.username, name: u.Fname ?? u.FirstName } });
});

// ---------- Generic collections ----------
router.param("collection", (req, res, next, name) => {
  if (!COLLECTIONS.has(name)) return res.status(404).json({ message: "Not found" });
  next();
});

router.get("/:collection", async (req, res) => {
  const filter = {};
  for (const [k, v] of Object.entries(req.query)) {
    if (k.startsWith("_")) continue;
    filter[k] = Array.isArray(v) ? { $in: v.flatMap((x) => valueMatch(x).$in ?? [x]) } : valueMatch(v);
  }
  const docs = await col(req.params.collection).find(filter).toArray();
  res.json(docs.map(clean));
});

router.get("/:collection/:id", async (req, res) => {
  const doc = await col(req.params.collection).findOne(idFilter(req.params.id));
  if (!doc) return res.status(404).json({ message: "Not found" });
  res.json(clean(doc));
});

router.post("/:collection", async (req, res) => {
  const { _id, ...body } = req.body ?? {};
  const doc = { ...body, id: body.id ?? Date.now() };
  await col(req.params.collection).insertOne(doc);
  res.status(201).json(clean(doc));
});

async function update(req, res, replace) {
  const { _id, id: _ignored, ...body } = req.body ?? {};
  const c = col(req.params.collection);
  const filter = idFilter(req.params.id);
  const existing = await c.findOne(filter);
  if (!existing) return res.status(404).json({ message: "Not found" });
  const next = replace ? { ...body, id: existing.id } : { ...existing, ...body };
  delete next._id;
  await c.replaceOne({ _id: existing._id }, next);
  res.json(clean({ _id: existing._id, ...next }));
}
router.patch("/:collection/:id", (req, res) => update(req, res, false));
router.put("/:collection/:id", (req, res) => update(req, res, true));

router.delete("/:collection/:id", async (req, res) => {
  const result = await col(req.params.collection).deleteOne(idFilter(req.params.id));
  if (!result.deletedCount) return res.status(404).json({ message: "Not found" });
  res.json({});
});

app.use("/api", router);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

export default app;
