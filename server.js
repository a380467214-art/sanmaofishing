import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '64kb' }));

let adminDb = null;
try {
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const firebaseCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (firebaseCfg.projectId && firebaseCfg.firestoreDatabaseId) {
      const adminApp = getApps().length
        ? getApps()[0]
        : initializeApp({
            credential: applicationDefault(),
            projectId: firebaseCfg.projectId,
          });
      adminDb = getFirestore(adminApp, firebaseCfg.firestoreDatabaseId);
    }
  }
} catch (err) {
  console.warn('Admin Firestore init skipped:', err instanceof Error ? err.message : String(err));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'sanmao-pixel-fishing' });
});

app.get('/api/leaderboard', async (req, res) => {
  if (!adminDb) {
    return res.json({ entries: [], source: 'unavailable' });
  }
  const sort = req.query.sort === 'coins' ? 'coins' : 'dexCount';
  try {
    const snap = await adminDb
      .collection('leaderboard')
      .orderBy(sort, 'desc')
      .limit(20)
      .get();

    const entries = snap.docs.map((docSnap) => {
      const d = docSnap.data() || {};
      return {
        id: docSnap.id,
        nickname: typeof d.nickname === 'string' ? d.nickname.slice(0, 40) : '渔夫喵',
        dexCount: typeof d.dexCount === 'number' ? d.dexCount : 0,
        coins: typeof d.coins === 'number' ? d.coins : 0,
        totalCaught: typeof d.totalCaught === 'number' ? d.totalCaught : 0,
        titleKey: typeof d.titleKey === 'string' ? d.titleKey : 'novice',
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
      };
    });
    res.json({ entries, source: 'firestore' });
  } catch (err) {
    console.warn('Leaderboard read fallback:', err instanceof Error ? err.message : String(err));
    res.json({ entries: [], source: 'fallback' });
  }
});

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir, { maxAge: '1h', index: false }));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Sanmao Pixel Fishing listening at http://localhost:${port}`);
});
