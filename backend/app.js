// Backend opsional UMKMAJU. Menggunakan Node.js built-in (tanpa package.json).
// Jalankan: SUPABASE_URL="..." SUPABASE_SERVICE_ROLE_KEY="..." node app.js
// Jangan pernah menaruh Service Role Key di frontend atau membagikannya ke publik.
const http = require("http");
const PORT = process.env.PORT || 3000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const server = http.createServer(async (req, res) => {
  const headers = {
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Content-Type": "application/json; charset=utf-8"
  };
  if (req.method === "OPTIONS") { res.writeHead(204, headers); return res.end(); }
  if (req.url === "/api/health" && req.method === "GET") {
    res.writeHead(200, headers); return res.end(JSON.stringify({ status: "ok", service: "UMKMAJU API" }));
  }
  if (req.url === "/api/transactions" && req.method === "GET") {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      res.writeHead(503, headers); return res.end(JSON.stringify({ error: "Konfigurasi Supabase backend belum diisi." }));
    }
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/transactions?select=*&order=transaction_date.asc`, {
        headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }
      });
      const data = await response.json();
      res.writeHead(response.status, headers); return res.end(JSON.stringify(data));
    } catch (error) {
      res.writeHead(500, headers); return res.end(JSON.stringify({ error: "Gagal mengambil transaksi." }));
    }
  }
  res.writeHead(404, headers); res.end(JSON.stringify({ error: "Endpoint tidak ditemukan." }));
});
server.listen(PORT, () => console.log(`UMKMAJU API berjalan pada port ${PORT}`));
