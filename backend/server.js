import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "node:crypto";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json({ limit: "64kb" }));

const username = process.env.DIGIFLAZZ_USERNAME;
const apiKey = process.env.DIGIFLAZZ_API_KEY;
const testing = process.env.DIGIFLAZZ_TESTING !== "false";

const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");

app.get("/health", (_req, res) => res.json({ ok: true, service: "JEKK TOPUP API" }));

// Fetch and cache this data in a production database; do not call price-list on every app view.
app.get("/api/products", async (_req, res) => {
  if (!username || !apiKey) return res.status(503).json({ error: "Supplier belum dikonfigurasi." });
  try {
    const response = await fetch("https://api.digiflazz.com/v1/price-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cmd: "prepaid", username, sign: md5(username + apiKey + "pricelist") })
    });
    const payload = await response.json();
    if (!response.ok) return res.status(502).json({ error: "Supplier tidak dapat dihubungi." });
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

// This endpoint is intentionally not exposed as an open production checkout.
// Add authentication, payment verification, SKU allowlisting, database idempotency,
// fraud/rate limiting, and payment-settlement checks before enabling real orders.
app.post("/api/orders", async (req, res) => {
  if (!username || !apiKey) return res.status(503).json({ error: "Supplier belum dikonfigurasi." });
  const { sku, customerNo, refId } = req.body || {};
  if (!sku || !customerNo || !refId) return res.status(400).json({ error: "sku, customerNo, dan refId wajib." });
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(String(refId))) return res.status(400).json({ error: "refId tidak valid." });

  try {
    const response = await fetch("https://api.digiflazz.com/v1/transaction", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username, buyer_sku_code: sku, customer_no: customerNo, ref_id: refId,
        sign: md5(username + apiKey + refId), testing
      })
    });
    const payload = await response.json();
    res.status(response.ok ? 200 : 502).json(payload);
  } catch {
    res.status(502).json({ error: "Transaksi supplier gagal dihubungi." });
  }
});

app.listen(process.env.PORT || 8080, () => {
  console.log(`JEKK TOPUP API listening on ${process.env.PORT || 8080}`);
});
