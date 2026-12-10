import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pg from "pg";
import { rateLimit } from "express-rate-limit";

dotenv.config();

const { Pool } = pg;
const app = express();
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET;
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL || !JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("DATABASE_URL dan JWT_SECRET minimal 32 karakter wajib diatur.");
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });

app.use(cors({
  origin: process.env.CORS_ORIGIN || false
}));
app.use(express.json({ limit: "64kb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

const md5 = (s) =>
  crypto.createHash("md5").update(s).digest("hex");

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(254) UNIQUE NOT NULL,
      phone VARCHAR(25),
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('customer', 'admin')),
      token_version INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique
    ON users(phone) WHERE phone IS NOT NULL AND phone <> ''
  `);

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    if (adminPassword.length < 12) {
      throw new Error("ADMIN_PASSWORD harus minimal 12 karakter.");
    }

    const hash = await bcrypt.hash(adminPassword, 12);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Administrator', $1, $2, 'admin')
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [adminEmail, hash]
    );

    if (result.rowCount) {
      console.log("Akun admin awal berhasil dibuat.");
    } else {
      const existing = await pool.query(
        "SELECT role FROM users WHERE email = $1",
        [adminEmail]
      );
      if (existing.rows[0]?.role !== "admin") {
        console.warn("Email ADMIN_EMAIL sudah dipakai akun non-admin. Gunakan email admin lain.");
      }
    }
  }
}

function createToken(user) {
  return jwt.sign(
    { sub: String(user.id), ver: user.token_version },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";

    if (!token) {
      return res.status(401).json({ error: "Silakan login." });
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const result = await pool.query(
      `SELECT id, name, email, phone, role, token_version
       FROM users WHERE id = $1`,
      [payload.sub]
    );

    const user = result.rows[0];

    if (!user || user.token_version !== payload.ver) {
      return res.status(401).json({ error: "Sesi tidak berlaku. Silakan login kembali." });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Token tidak valid atau kedaluwarsa." });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Akses khusus admin." });
  }
  next();
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "JEKK TOPUP API" });
});

app.post("/api/auth/register", authLimiter, async (req, res) => {
  try {
    const { name, email, phone, password } = req.body || {};
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPhone = String(phone || "").trim();

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({ error: "Nama, email, dan password wajib diisi." });
    }
    if (cleanName.length > 100 || cleanEmail.length > 254) {
      return res.status(400).json({ error: "Nama atau email terlalu panjang." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: "Format email tidak valid." });
    }
    if (typeof password !== "string" || password.length < 10 || password.length > 72) {
      return res.status(400).json({ error: "Password harus 10 sampai 72 karakter." });
    }
    if (cleanPhone.length > 25) {
      return res.status(400).json({ error: "Nomor HP tidak valid." });
    }

    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, phone, role, token_version`,
      [cleanName, cleanEmail, cleanPhone || null, hash]
    );

    const user = result.rows[0];
    res.status(201).json({
      message: "Pendaftaran berhasil.",
      token: createToken(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "Email atau nomor HP sudah digunakan." });
    }
    console.error(error);
    res.status(500).json({ error: "Pendaftaran gagal." });
  }
});

app.post("/api/auth/login", authLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password;

    if (!email || typeof password !== "string") {
      return res.status(400).json({ error: "Email dan password wajib diisi." });
    }

    const result = await pool.query(
      `SELECT id, name, email, phone, role, password_hash, token_version
       FROM users WHERE email = $1`,
      [email]
    );

    const user = result.rows[0];
    const valid = user && await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return res.status(401).json({ error: "Email atau password salah." });
    }

    res.json({
      message: "Login berhasil.",
      token: createToken(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Login gagal." });
  }
});

app.get("/api/auth/me", authenticate, (req, res) => {
  const { id, name, email, phone, role } = req.user;
  res.json({ user: { id, name, email, phone, role } });
});

app.post("/api/auth/logout", authenticate, async (req, res) => {
  await pool.query(
    "UPDATE users SET token_version = token_version + 1 WHERE id = $1",
    [req.user.id]
  );
  res.json({ message: "Logout berhasil." });
});

app.get("/api/admin/dashboard", authenticate, adminOnly, async (_req, res) => {
  const result = await pool.query(`
    SELECT
      COUNT(*)::int AS total_users,
      COUNT(*) FILTER (WHERE role = 'admin')::int AS total_admins
    FROM users
  `);
  res.json({ dashboard: result.rows[0] });
});

app.get("/api/products", async (_req, res) => {
  const username = process.env.DIGIFLAZZ_USERNAME;
  const apiKey = process.env.DIGIFLAZZ_API_KEY;

  if (!username || !apiKey) {
    return res.status(503).json({ error: "Supplier belum dikonfigurasi." });
  }

  try {
    const response = await fetch("https://api.digiflazz.com/v1/price-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cmd: "prepaid",
        username,
        sign: md5(username + apiKey + "pricelist")
      })
    });
    const payload = await response.json();

    if (!response.ok) {
      return res.status(502).json({ error: "Supplier tidak dapat dihubungi." });
    }

    const products = (payload.data || []).map(p => ({
      sku: p.buyer_sku_code,
      name: p.product_name,
      category: p.category,
      brand: p.brand,
      price: p.price,
      active: p.buyer_product_status === true && p.seller_product_status === true
    }));

    res.json({ products });
  } catch {
    res.status(502).json({ error: "Gagal mengambil daftar harga supplier." });
  }
});

// Transaksi sengaja dikunci sampai pembayaran, verifikasi,
// validasi SKU, dan idempotensi sudah diterapkan.
app.post("/api/orders", authenticate, (_req, res) => {
  res.status(503).json({
    error: "Checkout belum diaktifkan. Sistem pembayaran dan verifikasi pesanan belum siap."
  });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Terjadi kesalahan server." });
});

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`JEKK TOPUP API listening on ${PORT}`);
    });
  })
  .catch(error => {
    console.error("Gagal menyiapkan database:", error);
    process.exit(1);
  });
