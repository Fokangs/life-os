// Wallet and store. Prices live on the server so the UI cannot change them.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import * as ai from './ai.js';
// Real brand names used only as fiction: [name, field, your followers, reputation, payment]. Field '' = any public figure.
const BRANDS = [['Nike', 'deportista', 20000, 55, 8000], ['Adidas', 'deportista', 15000, 55, 6000], ['Puma', 'deportista', 3000, 45, 900], ['Spotify', 'músico', 5000, 45, 1500], ['Fender', 'músico', 2000, 40, 600], ['Zara', 'modelo', 5000, 50, 1200], ['Gucci', 'modelo', 100000, 70, 40000], ['Samsung', 'creador', 10000, 50, 3000], ['Red Bull', '', 8000, 40, 2500], ['Coca-Cola', '', 50000, 65, 15000]];
const nextMonth = (iso, day) => { const d = new Date(iso); const m = d.getUTCMonth() + 1; const last = new Date(Date.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate(); return new Date(Date.UTC(d.getUTCFullYear(), m, Math.min(day, last))).toISOString().slice(0, 10); };
const plus = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
const recurring = (b) => ['alquiler', 'sueldo', 'suscripcion', 'cuotas'].includes(b);
export function shopRoutes(app, send, note) {
    const file = path.join(process.env.LIFE_OS_DATA_DIR || path.join(process.cwd(), 'data'), 'shop.json');
    let db = { balance: null, owned: [], results: [], followers: 1000, days: 0, offers: [], reputation: 50 };
    const empty = structuredClone(db);
    const reload = () => { db = structuredClone(empty); try {
        db = { ...db, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
    }
    catch { /* first run */ } };
    try {
        db = { ...db, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
    }
    catch { /* first run */ }
    const today = () => plus(db.start || new Date().toISOString().slice(0, 10), db.days);
    const schedule = (i) => { i.anchor = new Date(today()).getUTCDate(); i.due = nextMonth(today(), i.anchor); };
    const save = () => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(db)); };
    app.post('/api/shop/accept', (req, res) => {
        const o = db.offers.find(x => x.brand === req.body.brand && !x.done);
        if (!o || db.balance === null)
            return res.status(400).json({ error: 'Oferta no disponible.' });
        o.done = true;
        db.reputation = Math.min(100, db.reputation + 3);
        db.balance += o.pay;
        db.followers = Math.round(db.followers * 1.15);
        save();
        res.json(db);
    });
    app.get('/api/shop', (_q, res) => res.json({ ...db, today: today() }));
    app.post('/api/shop/start', (req, res) => {
        const { balance, start, field, isPublic } = req.body;
        const n = Number(balance);
        if (db.start || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(Date.parse(start)))
            return res.status(400).json({ error: 'Fecha no válida o ya elegida.' });
        if (db.balance === null) {
            if (!Number.isFinite(n) || n < 0)
                return res.status(400).json({ error: 'Saldo no válido.' });
            db.balance = n;
        }
        Object.assign(db, { start, field: String(field), isPublic: Boolean(isPublic) });
        db.owned.filter(i => recurring(i.billing)).forEach(schedule);
        save();
        res.json({ ...db, today: today() });
    });
    app.post('/api/shop/search', async (req, res) => {
        if (!ai.ready())
            return res.status(400).json({ error: 'Conecta la IA en Settings.' });
        try {
            const out = await ai.askJson(`Tienda de un juego de simulación. El jugador busca ${JSON.stringify(String(req.body.q || 'recomendados'))}. Crea 4 productos o servicios ficticios de distinta calidad con precios realistas en euros. Si busca un profesional (abogado, cocinero, asesor...), cada opción es una persona inventada: billing "sueldo", price mensual y "contact" con nombre y oficio. En viviendas ofrece opciones de "compra" y de "alquiler" (price mensual). El resto es "compra". Formato {"items":[{"name":"","description":"","quality":"básica|media|alta|lujo","price":0,"billing":"compra|alquiler|sueldo|suscripcion","contact":""}]}`);
            db.results = (out.items || []).slice(0, 6).filter((i) => i.name && Number(i.price) > 0)
                .map((i) => ({ id: randomUUID(), name: String(i.name), description: String(i.description || ''), quality: String(i.quality || 'media'), price: Math.round(Number(i.price) * 100) / 100, billing: ['alquiler', 'sueldo', 'suscripcion'].includes(i.billing) ? i.billing : 'compra', contact: i.billing === 'sueldo' ? String(i.contact || i.name) : undefined }));
            save();
            res.json(db);
        }
        catch (e) {
            res.status(502).json({ error: e.message });
        }
    });
    app.post('/api/shop/buy', (req, res) => {
        const item = db.results.find(i => i.id === req.body.id);
        const months = req.body.finance && item?.billing === 'compra' ? 12 : 0;
        const bought = item && { ...item, id: randomUUID() };
        if (bought && months) {
            bought.billing = 'cuotas';
            bought.price = Math.round(item.price * 108 / months) / 100;
            bought.left = months - 1;
        }
        if (!bought || db.balance === null || bought.price > db.balance)
            return res.status(400).json({ error: 'Saldo insuficiente.' });
        db.balance = Math.round((db.balance - bought.price) * 100) / 100;
        if (recurring(bought.billing))
            schedule(bought);
        db.owned.push(bought);
        save();
        if (bought.contact)
            send(bought.contact, 'Hola, ya estoy a tu disposición. ¿Por dónde empezamos?');
        res.json(db);
    });
    app.post('/api/shop/sell', (req, res) => {
        const i = db.owned.findIndex(x => x.id === req.body.id);
        if (i < 0 || db.balance === null)
            return res.status(404).json({ error: 'No lo tienes.' });
        const [item] = db.owned.splice(i, 1);
        if (item.billing === 'compra' || !item.billing)
            db.balance = Math.round((db.balance + item.price * 0.6) * 100) / 100;
        save();
        res.json(db);
    });
    // Called on every "Advance day".
    const tick = async (days) => {
        for (let d = 0; d < days; d++) {
            db.days++;
            db.followers = Math.round(db.followers * (0.99 + Math.random() * 0.05));
            db.reputation = Math.max(0, Math.min(100, db.reputation + Math.floor(Math.random() * 3) - 1));
            const now = today();
            db.owned = db.owned.filter(i => {
                if (!recurring(i.billing) || !i.due)
                    return true;
                if (plus(now, 3) === i.due)
                    note(`El ${i.due} se cobran ${i.price} € de ${i.name}.`);
                if (now < i.due)
                    return true;
                if (db.balance < i.price) {
                    note(`Impago: pierdes ${i.name}.`);
                    return false;
                }
                db.balance = Math.round((db.balance - i.price) * 100) / 100;
                note(`Cobrados ${i.price} € de ${i.name}.`);
                i.due = nextMonth(i.due, i.anchor);
                if (i.billing === 'cuotas' && --i.left <= 0)
                    i.billing = 'compra';
                return true;
            });
        }
        for (const [brand, field, min, rep, pay] of BRANDS)
            if (db.isPublic && (!field || field === db.field) && db.followers >= min && db.reputation >= rep && !db.offers.some(o => o.brand === brand)) {
                db.offers.push({ brand, pay, done: false });
                send(`${brand} ✓`, `[Simulado] Te seguimos y queremos colaborar contigo. Ofrecemos ${pay} €. Puedes aceptar en Wallet.`, ['ig', 'tt', 'direct'][Math.floor(Math.random() * 3)]);
            }
        save();
        const staff = db.owned.filter(i => i.contact);
        if (staff.length && Math.random() < 0.5) {
            const who = staff[Math.floor(Math.random() * staff.length)].contact;
            let text = '¿Tienes un momento? Quiero comentarte algo.';
            if (ai.ready())
                try {
                    text = String((await ai.askJson(`Eres ${who}, contratado por el jugador. Escríbele por iniciativa propia un mensaje breve en español sobre tu trabajo. Formato {"text":""}`)).text || text);
                }
                catch { /* keep default */ }
            send(who, text);
        }
    };
    return Object.assign(tick, { reload });
}
