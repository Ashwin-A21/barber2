import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';

const app = express();
const PORT = Number(process.env.API_PORT || process.env.PORT || 3001);
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || '';
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));

// Simple in-memory session tokens for optional admin auth
const activeSessions = new Set();

const dbConfigured = Boolean(
  process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME,
);

const pool = dbConfigured
  ? mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    })
  : null;

function requireDb(req, res, next) {
  if (!pool) {
    return res.status(503).json({
      error: 'Database not configured. Copy .env.example to .env and add Hostinger MySQL details.',
    });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!ADMIN_PASSCODE) return next();
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !activeSessions.has(token)) {
    return res.status(401).json({ error: 'Admin authorization required.' });
  }
  return next();
}

function mapReservationRow(row) {
  let addonIds = [];
  try {
    addonIds = JSON.parse(row.addon_ids_json || '[]');
  } catch {
    addonIds = [];
  }
  return {
    id: row.id,
    code: row.code,
    serviceId: row.service_id,
    addonIds,
    barberId: row.barber_id,
    assignedBarberId: row.assigned_barber_id,
    date: row.date,
    time: row.time,
    durationMin: Number(row.duration_min),
    totalPrice: Number(row.total_price),
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email,
    drink: row.drink,
    notes: row.notes || '',
    adminNote: row.admin_note || undefined,
    smsReminder: Boolean(row.sms_reminder),
    emailReminder: Boolean(row.email_reminder),
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

app.get('/api/health', async (_req, res) => {
  if (!pool) {
    return res.json({ ok: false, dbConfigured: false, message: 'Add Hostinger MySQL credentials to .env' });
  }
  try {
    await pool.query('SELECT 1');
    return res.json({ ok: true, dbConfigured: true, authRequired: Boolean(ADMIN_PASSCODE) });
  } catch (err) {
    return res.status(500).json({ ok: false, dbConfigured: true, error: err.message });
  }
});

app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PASSCODE) {
    return res.json({ ok: true, token: 'open-local', authRequired: false });
  }
  const passcode = String(req.body?.passcode || '');
  const a = Buffer.from(passcode);
  const b = Buffer.from(ADMIN_PASSCODE);
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid admin passcode.' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  activeSessions.add(token);
  return res.json({ ok: true, token, authRequired: true });
});

app.get('/api/bootstrap', requireDb, async (_req, res) => {
  try {
    const [configRows] = await pool.query(
      'SELECT config_json FROM studio_config WHERE id = 1 LIMIT 1',
    );
    const [blockRows] = await pool.query(
      'SELECT id, barber_id AS barberId, date, time, reason FROM blocked_slots ORDER BY created_at DESC',
    );
    const [resRows] = await pool.query(
      'SELECT * FROM reservations ORDER BY created_at DESC',
    );

    let config = null;
    if (configRows.length > 0) {
      config = JSON.parse(configRows[0].config_json);
      config.blockedSlots = blockRows;
    }

    return res.json({
      config,
      reservations: resRows.map(mapReservationRow),
      authRequired: Boolean(ADMIN_PASSCODE),
    });
  } catch (err) {
    console.error('GET /api/bootstrap error:', err);
    return res.status(500).json({ error: err.message });
  }
});

app.put('/api/config', requireDb, requireAdmin, async (req, res) => {
  const config = req.body;
  if (!config || typeof config !== 'object') {
    return res.status(400).json({ error: 'Invalid studio configuration payload.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { blockedSlots = [], ...configWithoutBlocks } = config;
    await conn.query(
      `INSERT INTO studio_config (id, config_json)
       VALUES (1, ?)
       ON DUPLICATE KEY UPDATE config_json = VALUES(config_json)`,
      [JSON.stringify(configWithoutBlocks)],
    );

    await conn.query('DELETE FROM blocked_slots');
    if (Array.isArray(blockedSlots) && blockedSlots.length > 0) {
      const values = blockedSlots.map((b) => [
        String(b.id),
        String(b.barberId),
        String(b.date),
        String(b.time),
        String(b.reason || 'Blocked'),
      ]);
      await conn.query(
        'INSERT INTO blocked_slots (id, barber_id, date, time, reason) VALUES ?',
        [values],
      );
    }

    await conn.commit();
    return res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    console.error('PUT /api/config error:', err);
    return res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.get('/api/reservations', requireDb, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM reservations ORDER BY created_at DESC');
    return res.json(rows.map(mapReservationRow));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/reservations', requireDb, async (req, res) => {
  const r = req.body;
  if (!r || !r.id || !r.code || !r.serviceId || !r.date || !r.time || !r.customerName) {
    return res.status(400).json({ error: 'Missing required reservation fields.' });
  }

  try {
    // Check collision against active confirmed/pending bookings for same barber, date, time
    const [conflicts] = await pool.query(
      `SELECT id FROM reservations
       WHERE assigned_barber_id = ? AND date = ? AND time = ?
         AND status IN ('pending', 'confirmed')
         AND id <> ?
       LIMIT 1`,
      [r.assignedBarberId, r.date, r.time, r.id],
    );
    if (conflicts.length > 0) {
      return res.status(409).json({
        error: 'That time slot was just reserved. Please pick another time.',
      });
    }

    await pool.query(
      `INSERT INTO reservations (
         id, code, service_id, addon_ids_json, barber_id, assigned_barber_id,
         date, time, duration_min, total_price, customer_name, customer_phone,
         customer_email, drink, notes, admin_note, sms_reminder, email_reminder, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         service_id = VALUES(service_id),
         addon_ids_json = VALUES(addon_ids_json),
         barber_id = VALUES(barber_id),
         assigned_barber_id = VALUES(assigned_barber_id),
         date = VALUES(date),
         time = VALUES(time),
         duration_min = VALUES(duration_min),
         total_price = VALUES(total_price),
         customer_name = VALUES(customer_name),
         customer_phone = VALUES(customer_phone),
         customer_email = VALUES(customer_email),
         drink = VALUES(drink),
         notes = VALUES(notes),
         admin_note = VALUES(admin_note),
         sms_reminder = VALUES(sms_reminder),
         email_reminder = VALUES(email_reminder),
         status = VALUES(status)`,
      [
        r.id,
        r.code,
        r.serviceId,
        JSON.stringify(Array.isArray(r.addonIds) ? r.addonIds : []),
        r.barberId,
        r.assignedBarberId,
        r.date,
        r.time,
        Number(r.durationMin || 45),
        Number(r.totalPrice || 0),
        String(r.customerName).slice(0, 160),
        String(r.customerPhone || '').slice(0, 64),
        String(r.customerEmail || '').slice(0, 190),
        String(r.drink || 'Espresso').slice(0, 80),
        String(r.notes || ''),
        r.adminNote ? String(r.adminNote) : null,
        r.smsReminder ? 1 : 0,
        r.emailReminder ? 1 : 0,
        r.status || 'pending',
      ],
    );

    const [saved] = await pool.query('SELECT * FROM reservations WHERE id = ? LIMIT 1', [r.id]);
    return res.status(201).json(mapReservationRow(saved[0]));
  } catch (err) {
    console.error('POST /api/reservations error:', err);
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/reservations/:id/status', requireDb, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status, adminNote } = req.body || {};
  const allowed = ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  try {
    await pool.query(
      'UPDATE reservations SET status = ?, admin_note = COALESCE(?, admin_note) WHERE id = ?',
      [status, adminNote ?? null, id],
    );
    const [rows] = await pool.query('SELECT * FROM reservations WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Reservation not found.' });
    return res.json(mapReservationRow(rows[0]));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/reservations/:id/cancel', requireDb, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("UPDATE reservations SET status = 'cancelled' WHERE id = ?", [id]);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/reservations/:id', requireDb, requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM reservations WHERE id = ?', [id]);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/newsletter', requireDb, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  try {
    await pool.query(
      'INSERT IGNORE INTO newsletter_subscribers (email) VALUES (?)',
      [email],
    );
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(
    `barber API running on http://localhost:${PORT} (MySQL ${dbConfigured ? 'configured' : 'NOT configured — fill in .env'})`,
  );
});
