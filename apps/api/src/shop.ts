// Wallet and store. Prices live on the server so the UI cannot change them.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import * as ai from './ai.js';

type Item = { id: string; name: string; description: string; quality: string; price: number };
export function shopRoutes(app: Express) {
  const file = path.join(process.env.LIFE_OS_DATA_DIR || path.join(process.cwd(), 'data'), 'shop.json');
  let db: { balance: number | null; owned: Item[]; results: Item[] } = { balance: null, owned: [], results: [] };
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first run */ }
  const save = () => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(db)); };

  app.get('/api/shop', (_q, res) => res.json(db));
  app.post('/api/shop/start', (req, res) => {
    const n = Number(req.body.balance);
    if (db.balance !== null || !Number.isFinite(n) || n < 0) return res.status(400).json({ error: 'Saldo no válido o ya elegido.' });
    db.balance = n; save(); res.json(db);
  });
  app.post('/api/shop/search', async (req, res) => {
    if (!ai.ready()) return res.status(400).json({ error: 'Conecta la IA en Settings.' });
    try {
      const out = await ai.askJson(`Tienda de un juego de simulación. El jugador busca ${JSON.stringify(String(req.body.q || 'recomendados'))}. Crea 4 productos o servicios ficticios de distinta calidad con precios realistas en euros. Formato {"items":[{"name":"","description":"","quality":"básica|media|alta|lujo","price":0}]}`);
      db.results = (out.items || []).slice(0, 6).filter((i: any) => i.name && Number(i.price) > 0)
        .map((i: any) => ({ id: randomUUID(), name: String(i.name), description: String(i.description || ''), quality: String(i.quality || 'media'), price: Math.round(Number(i.price) * 100) / 100 }));
      save(); res.json(db);
    } catch (e) { res.status(502).json({ error: (e as Error).message }); }
  });
  app.post('/api/shop/buy', (req, res) => {
    const item = db.results.find(i => i.id === req.body.id);
    if (!item || db.balance === null || item.price > db.balance) return res.status(400).json({ error: 'Saldo insuficiente.' });
    db.balance = Math.round((db.balance - item.price) * 100) / 100;
    db.owned.push({ ...item, id: randomUUID() }); save(); res.json(db);
  });
  app.post('/api/shop/sell', (req, res) => {
    const i = db.owned.findIndex(x => x.id === req.body.id);
    if (i < 0 || db.balance === null) return res.status(404).json({ error: 'No lo tienes.' });
    const [item] = db.owned.splice(i, 1);
    db.balance = Math.round((db.balance + item.price * 0.6) * 100) / 100; save(); res.json(db);
  });
}
