import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import * as ai from './ai.js';
import { shopRoutes } from './shop.js';
import { studioRoutes } from './studio.js';
import { autonomy } from './auto.js';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
const now = () => new Date().toISOString(), id = () => randomUUID();
const app = express();
const origins = ['http://tauri.localhost', 'https://tauri.localhost', 'tauri://localhost', 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '2mb' }));
const dataDir = path.resolve(process.env.LIFE_OS_DATA_DIR || path.join(process.cwd(), 'data'));
fs.mkdirSync(dataDir, { recursive: true });
const dbFile = path.join(dataDir, 'world.json');
const initial = { version: 2, world: { id: 'world-demo', name: 'New City', universe: 'realistic', worldType: 'private', simulationDay: 1, speed: 1, ownerId: 'user-demo', createdAt: now() }, character: { id: 'char-main', name: 'Alex Morgan', username: 'alexm', occupation: 'Footballer', sectors: ['football'], city: 'London', organization: 'Northbridge FC', bio: 'Young professional footballer building a career.', traits: ['ambitious', 'loyal', 'reserved'], communicationStyle: 'casual, thoughtful', goals: ['Earn a regular first-team place', 'Build a positive public reputation'], autonomy: 4 }, users: [{ id: 'user-demo', username: 'demo', email: 'demo@lifeos.local', passwordHash: '', createdAt: now() }], members: [{ id: 'member-demo', worldId: 'world-demo', userId: 'user-demo', role: 'owner' }], items: [{ id: 'item-1', type: 'news', title: 'Northbridge FC prepares for the new season', body: 'The club is expected to announce its pre-season plans soon.', sector: 'football', source: 'Touchline Daily', status: 'confirmed', createdAt: now(), characterId: 'char-main' }], posts: [{ id: 'post-1', account: 'Touchline Daily', handle: '@touchlinedaily', sector: 'football', text: 'Northbridge FC are preparing for a busy summer. More updates soon.', createdAt: now(), kind: 'news', likes: 24, comments: [], worldId: 'world-demo' }], messages: [], conversations: [], stories: [], videos: [], emails: [], notifications: [], relationships: [], memories: [{ id: 'mem-1', characterId: 'char-main', kind: 'identity', text: 'Alex is an ambitious young footballer at Northbridge FC.', importance: 10, createdAt: now() }], organizations: [{ id: 'org-1', name: 'Northbridge FC', type: 'club', sector: 'football', budget: 2500000, currency: 'GBP', reputation: 72, worldId: 'world-demo' }], contracts: [], transactions: [], events: [], calendar: [], lastSimulationAt: Date.now() };
function load() { if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify(initial, null, 2));
    return structuredClone(initial);
} try {
    const s = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    return { ...structuredClone(initial), ...s };
}
catch {
    return structuredClone(initial);
} }
let state = load();
function save() { fs.writeFileSync(dbFile, JSON.stringify(state, null, 2)); }
const sectors = ['football', 'music', 'fashion', 'business', 'gaming', 'general'];
const media = { football: ['Touchline Daily', 'Transfer Radar', 'The Matchroom', 'Away End News'], music: ['Soundwave Report', 'Studio Insider', 'The Gig Guide'], fashion: ['Threadline', 'Streetwear Watch', 'The Lookbook'], business: ['Market Brief', 'Founder Desk', 'City Ledger'], gaming: ['Respawn Report', 'Patch Notes Daily', 'Arena Insider'], general: ['City Observer', 'The Daily Loop'] };
const handle = (n) => '@' + n.toLowerCase().replace(/[^a-z0-9]+/g, '');
function post(account, sector, text, kind = 'world-update') { const p = { id: id(), account, handle: handle(account), sector, text, kind, createdAt: now(), likes: Math.floor(Math.random() * 80) + 4, comments: [], worldId: state.world.id }; state.posts.unshift(p); notify('social', `${account} publicó una actualización`, p.id); return p; }
function notify(type, text, refId) { state.notifications.unshift({ id: id(), type, text, refId, read: false, createdAt: now(), worldId: state.world.id }); }
function event(type, title, details, characterId = state.character.id) { const e = { id: id(), type, title, details, characterId, worldId: state.world.id, occurredAt: now(), processed: false }; state.events.unshift(e); return e; }
function remember(kind, text, importance = 5) { state.memories.unshift({ id: id(), characterId: state.character.id, kind, text, importance, createdAt: now() }); state.memories = state.memories.slice(0, 500); }
function textFor(sector, day) { const c = state.character; const templates = { football: [`${c.organization} are reviewing squad plans as the season develops. Supporters are discussing ${c.name}'s role.`, `Football reporters are watching ${c.name}'s recent form and possible next steps.`, `A busy week is expected around ${c.organization}; club sources have not announced further details.`], music: [`Music writers are following ${c.name}'s next creative move.`, `Fans are speculating about a possible new release from ${c.name}; nothing has been announced.`], fashion: [`Streetwear accounts are discussing ${c.name}'s latest public style direction.`, `Fashion editors are watching for possible collaboration news involving ${c.name}.`], business: [`Industry observers are tracking ${c.name}'s next business move.`, `A new partnership could be an opportunity for ${c.name}, according to market commentary.`], gaming: [`Gaming community accounts are discussing ${c.name}'s latest activity.`, `Players are watching for upcoming announcements and creator collaborations.`], general: [`Local accounts are sharing updates from ${c.city}.`, `A new conversation is developing around ${c.name}.`] }; const a = templates[sector] || templates.general; return a[day % a.length]; }
function relevant() { return state.character.sectors.length ? state.character.sectors : ['general']; }
function runSimulation(days, offline = false) { const safe = Math.max(1, Math.min(90, Math.floor(days))); for (let d = 0; d < safe; d++) {
    state.world.simulationDay++;
    for (const sector of relevant()) {
        const list = media[sector] || media.general;
        const account = list[state.world.simulationDay % list.length];
        post(account, sector, textFor(sector, state.world.simulationDay));
    }
    if (state.world.simulationDay % 3 === 0) {
        const friend = state.relationships[0];
        if (friend) {
            state.relationships[0].trust = Math.min(100, (friend.trust || 20) + 1);
            state.relationships[0].affinity = Math.min(100, (friend.affinity || 20) + 2);
        }
    }
    if (state.world.simulationDay % 5 === 0) {
        const title = 'A new opportunity is being discussed';
        event('opportunity', title, `The world engine identified a potential opportunity for ${state.character.name}.`);
        notify('event', title);
    }
} if (!offline)
    state.lastSimulationAt = Date.now(); save(); return { simulationDay: state.world.simulationDay, days: safe, offline, postsGenerated: safe * relevant().length }; }
// Offline progression: elapsed real time is converted to simulated days using world speed.
function catchUp() { const elapsed = Math.max(0, Date.now() - state.lastSimulationAt); const interval = 86400000 / Math.max(0.01, Number(state.world.speed) || 1); const days = Math.min(30, Math.floor(elapsed / interval)); if (days > 0) {
    runSimulation(days, true);
    state.lastSimulationAt -= Math.floor(days * interval);
    save();
} }
catchUp();
setInterval(() => { catchUp(); }, 60000).unref();
function auth(req, res, next) { const raw = req.headers.authorization?.replace(/^Bearer\s+/i, ''); if (!raw) {
    req.userId = 'user-demo';
    return next();
} const [uid, signature] = raw.split('.'); const expected = createHmac('sha256', process.env.LIFE_OS_SECRET || 'dev-only-change-me').update(uid || '').digest('hex'); if (!uid || !signature || signature !== expected)
    return res.status(401).json({ error: 'Sesión no válida' }); req.userId = uid; next(); }
app.use('/api', auth);
app.get('/api/health', (_q, res) => res.json({ ok: true, app: 'LIFE OS API', version: '0.2.0', mode: 'local-development' }));
app.get('/api/state', (_q, res) => { catchUp(); res.json(state); });
app.put('/api/character', (req, res) => { const b = req.body; state.character = { ...state.character, ...b, sectors: Array.isArray(b.sectors) ? b.sectors.filter(x => sectors.includes(x)) : state.character.sectors, traits: Array.isArray(b.traits) ? b.traits : state.character.traits, goals: Array.isArray(b.goals) ? b.goals : state.character.goals }; remember('identity', `Character profile updated: ${state.character.occupation}, ${state.character.organization}.`, 8); save(); res.json(state.character); });
app.post('/api/context', (req, res) => { const { type, title, body, sector, source } = req.body; if (!['news', 'rumor', 'event'].includes(type) || !title || !body || !sectors.includes(sector) || !source)
    return res.status(400).json({ error: 'Faltan campos o valores válidos.' }); const item = { id: id(), type, title, body, sector, source, status: type === 'rumor' ? 'unverified' : 'confirmed', createdAt: now(), characterId: state.character.id, worldId: state.world.id }; state.items.unshift(item); post(source, sector, `${title}\n${body}${type === 'rumor' ? ' · RUMOR NO CONFIRMADO' : ''}`, type); event(type, title, body); remember('world-context', `${type}: ${title}. ${body}`, 7); save(); res.status(201).json(item); });
app.patch('/api/context/:id', (req, res) => { const item = state.items.find(x => x.id === req.params.id); if (!item)
    return res.status(404).json({ error: 'No encontrado' }); if (!['unverified', 'confirmed', 'denied'].includes(req.body.status))
    return res.status(400).json({ error: 'Estado no válido' }); item.status = req.body.status; post('World Desk', item.sector, `Actualización: “${item.title}” figura ahora como ${item.status === 'confirmed' ? 'confirmado' : item.status === 'denied' ? 'desmentido' : 'no verificado'}.`, 'fact-check'); event('fact-check', `Estado actualizado: ${item.title}`, item.status); save(); res.json(item); });
const shopTick = shopRoutes(app, (from, text, channel = 'direct') => { const m = { id: id(), conversationId: `${channel}-${from}`, senderId: from, recipientId: state.character.id, text, createdAt: now(), read: false }; state.messages.unshift(m); notify('message', `Mensaje de ${from}`, m.id); save(); }, text => { notify('payment', text); save(); });
app.get('/api/ai/config', (_q, res) => res.json(ai.publicConfig()));
app.put('/api/ai/config', (req, res) => { try {
    ai.saveConfig(req.body);
    res.json(ai.publicConfig());
}
catch (e) {
    res.status(400).json({ error: e.message });
} });
app.post('/api/ai/test', async (_q, res) => { if (!ai.ready())
    return res.status(400).json({ error: 'Falta la URL o la clave.' }); try {
    await ai.askJson('Devuelve {"ok":true}');
    res.json({ ok: true });
}
catch (e) {
    res.status(502).json({ error: e.message });
} });
const studioTick = studioRoutes(app, { stateFile: dbFile, current: () => state, flush: save, reload: () => { state = load(); save(); shopTick.reload(); }, reset: (name, c) => { state = structuredClone(initial); state.world = { ...state.world, id: id(), name, createdAt: now() }; state.character = { ...state.character, organization: '', sectors: ['general'], traits: [], goals: [], ...c, id: 'char-main' }; state.posts = []; state.messages = []; state.notifications = []; state.memories = []; state.events = []; state.items = []; state.relationships = []; state.lastSimulationAt = Date.now(); save(); }, publish: (owner, images) => { const p = post(owner, 'general', 'Dump del día 📸', 'photo'); Object.assign(p, { images }); save(); }, hello: name => { state.messages.unshift({ id: id(), conversationId: `direct-${name}`, senderId: name, recipientId: state.character.id, text: '¡Hola! ¿Qué tal?', createdAt: now(), read: false }); save(); } });
autonomy(app, { state: () => state, post: (who, text) => { post(who, 'general', text, 'ai'); save(); }, message: (who, text, channel) => { const m = { id: id(), conversationId: `${channel}-${who}`, senderId: who, recipientId: state.character.id, text, createdAt: now(), read: false }; state.messages.unshift(m); notify('message', `Mensaje de ${who}`, m.id); save(); } });
const worldContext = () => JSON.stringify({ world: state.world, character: state.character, context: state.items.slice(0, 8), recentPosts: state.posts.slice(0, 6).map(p => p.text), memories: state.memories.slice(0, 8).map(m => m.text) });
app.post('/api/simulate', async (req, res) => { const result = runSimulation(Number(req.body.days) || 1); studioTick(); await shopTick(Math.min(Math.max(Number(req.body.days) || 1, 1), 30)); if (ai.ready()) {
    try {
        const out = await ai.askJson(`Escribe 3 publicaciones nuevas en español para este mundo. Formato {"posts":[{"account":"","sector":"${sectors.join('|')}","text":""}]}. Mundo: ${worldContext()}`);
        for (const p of (out.posts || []).slice(0, 3))
            if (p.account && p.text && sectors.includes(p.sector))
                post(String(p.account), p.sector, String(p.text), 'ai');
        save();
    }
    catch (e) {
        result.aiError = e.message;
    }
} res.json(result); });
// Memory and autonomous character decisions.
app.get('/api/memory', (req, res) => res.json(state.memories.filter(m => !req.query.characterId || m.characterId === req.query.characterId)));
app.post('/api/memory', (req, res) => { if (!req.body.text)
    return res.status(400).json({ error: 'text requerido' }); const m = { id: id(), characterId: req.body.characterId || state.character.id, kind: req.body.kind || 'episodic', text: req.body.text, importance: Number(req.body.importance) || 5, createdAt: now() }; state.memories.unshift(m); save(); res.status(201).json(m); });
app.post('/api/ai/decide', async (req, res) => { if (!ai.ready())
    return res.json({ mode: 'local-fallback', action: { type: 'idle', text: 'IA sin configurar.' } }); try {
    res.json({ mode: 'provider', ...await ai.askJson(`Decide la siguiente acción del personaje. Formato {"decision":"","reason":"","action":{"type":"post|message|idle|memory","text":""}}. Mundo: ${JSON.stringify({ world: state.world, character: req.body.character || state.character })}`) });
}
catch (e) {
    res.status(502).json({ error: e.message });
} });
app.post('/api/ai/execute', (req, res) => { const { type, text, recipientId } = req.body; if (!text)
    return res.status(400).json({ error: 'text requerido' }); if (type === 'post') {
    const p = post(state.character.name, state.character.sectors[0] || 'general', text, 'character-post');
    remember('action', `Published: ${text}`, 6);
    return res.status(201).json(p);
} if (type === 'message') {
    if (!recipientId)
        return res.status(400).json({ error: 'recipientId requerido' });
    const m = { id: id(), conversationId: req.body.conversationId || 'direct-' + recipientId, senderId: state.character.id, recipientId, text, createdAt: now(), read: false };
    state.messages.unshift(m);
    notify('message', `New message from ${state.character.name}`, m.id);
    remember('social', `Sent a message: ${text}`, 4);
    save();
    return res.status(201).json(m);
} if (type === 'memory') {
    const m = { id: id(), characterId: state.character.id, kind: 'episodic', text, importance: 5, createdAt: now() };
    state.memories.unshift(m);
    save();
    return res.status(201).json(m);
} res.json({ status: 'idle' }); });
// Social networks, stories and short-form video metadata.
app.get('/api/posts', (_q, res) => res.json(state.posts));
app.post('/api/posts', (req, res) => { const { text, sector } = req.body; if (!text || !sectors.includes(sector))
    return res.status(400).json({ error: 'text y sector válidos requeridos' }); const p = post(state.character.name, sector, text, 'character-post'); save(); res.status(201).json(p); });
app.post('/api/posts/:id/interact', (req, res) => { const p = state.posts.find(x => x.id === req.params.id); if (!p)
    return res.status(404).json({ error: 'Post no encontrado' }); const { type, text } = req.body; if (type === 'like')
    p.likes = (p.likes || 0) + 1;
else if (type === 'comment') {
    p.comments ??= [];
    p.comments.push({ id: id(), author: state.character.username, text, createdAt: now() });
}
else if (type === 'repost') {
    post(state.character.name, p.sector, p.text, 'repost');
}
else
    return res.status(400).json({ error: 'Interacción inválida' }); save(); res.json(p); });
app.get('/api/stories', (_q, res) => res.json(state.stories));
app.post('/api/stories', (req, res) => { if (!req.body.mediaUrl && !req.body.text)
    return res.status(400).json({ error: 'mediaUrl o text requerido' }); const s = { id: id(), characterId: state.character.id, text: req.body.text || '', mediaUrl: req.body.mediaUrl || null, createdAt: now(), expiresAt: new Date(Date.now() + 86400000).toISOString(), views: 0 }; state.stories.unshift(s); save(); res.status(201).json(s); });
app.get('/api/videos', (_q, res) => res.json(state.videos));
app.post('/api/videos', (req, res) => { if (!req.body.title || !req.body.mediaUrl)
    return res.status(400).json({ error: 'title y mediaUrl requeridos' }); const v = { id: id(), title: req.body.title, caption: req.body.caption || '', mediaUrl: req.body.mediaUrl, creatorId: state.character.id, createdAt: now(), views: 0, likes: 0 }; state.videos.unshift(v); save(); res.status(201).json(v); });
// Conversations, messaging and mail.
app.get('/api/conversations', (_q, res) => res.json(state.conversations));
app.post('/api/conversations', (req, res) => { const c = { id: id(), type: req.body.type || 'direct', title: req.body.title || 'Conversation', memberIds: req.body.memberIds || [state.character.id], createdAt: now() }; state.conversations.unshift(c); save(); res.status(201).json(c); });
app.get('/api/messages', (req, res) => res.json(state.messages.filter(m => !req.query.conversationId || m.conversationId === req.query.conversationId)));
app.post('/api/messages', (req, res) => { const { conversationId, text, recipientId } = req.body; if (!text || (!conversationId && !recipientId))
    return res.status(400).json({ error: 'text y conversación/destinatario requeridos' }); const m = { id: id(), conversationId: conversationId || `direct-${recipientId}`, senderId: state.character.id, recipientId: recipientId || null, text, createdAt: now(), read: false }; state.messages.unshift(m); save(); res.status(201).json(m); if (ai.ready()) {
    const from = m.recipientId && m.recipientId !== 'char-main' ? String(m.recipientId) : state.relationships[0]?.name || 'Contacto';
    ai.askJson(`Eres ${from} y respondes por chat, en español, a este mensaje: ${JSON.stringify(m.text)}. Formato {"text":""}. Mundo: ${worldContext()}`).then(out => { if (!out.text)
        return; state.messages.unshift({ id: id(), conversationId: m.conversationId, senderId: from, recipientId: state.character.id, text: `${from}: ${out.text}`, createdAt: now(), read: false }); notify('message', 'Nuevo mensaje recibido', m.id); save(); }).catch(e => notify('system', `La IA no pudo responder: ${e.message}`));
} });
app.get('/api/emails', (req, res) => res.json(state.emails.filter(e => !req.query.folder || e.folder === req.query.folder)));
app.post('/api/emails', (req, res) => { const { to, subject, body } = req.body; if (!to || !subject || !body)
    return res.status(400).json({ error: 'to, subject y body requeridos' }); const e = { id: id(), from: state.character.username + '@lifeos.local', to, subject, body, folder: 'sent', read: true, createdAt: now() }; state.emails.unshift(e); notify('email', `Correo enviado: ${subject}`, e.id); save(); res.status(201).json(e); });
// Notifications.
app.get('/api/notifications', (req, res) => res.json(state.notifications));
app.patch('/api/notifications/:id/read', (req, res) => { const n = state.notifications.find(x => x.id === req.params.id); if (!n)
    return res.status(404).json({ error: 'Notificación no encontrada' }); n.read = true; save(); res.json(n); });
app.post('/api/notifications/read-all', (_q, res) => { state.notifications.forEach(n => n.read = true); save(); res.json({ ok: true }); });
// Relationships and social dynamics.
app.get('/api/relationships', (_q, res) => res.json(state.relationships));
app.post('/api/relationships', (req, res) => { const { name, role } = req.body; if (!name)
    return res.status(400).json({ error: 'name requerido' }); const r = { id: id(), characterId: state.character.id, name, role: role || 'acquaintance', affinity: 25, trust: 20, respect: 25, rivalry: 0, lastInteractionAt: null, history: [] }; state.relationships.unshift(r); save(); res.status(201).json(r); });
app.post('/api/relationships/:id/interact', (req, res) => { const r = state.relationships.find(x => x.id === req.params.id); if (!r)
    return res.status(404).json({ error: 'Relación no encontrada' }); const type = req.body.type || 'conversation'; const delta = Number(req.body.delta) || 3; r.affinity = Math.max(0, Math.min(100, r.affinity + delta)); r.trust = Math.max(0, Math.min(100, r.trust + (type === 'kept-promise' ? delta : Math.floor(delta / 2)))); r.lastInteractionAt = now(); r.history.unshift({ id: id(), type, notes: req.body.notes || '', createdAt: now() }); event('relationship', `Relationship changed: ${r.name}`, `${type} affected affinity and trust.`); remember('social', `Interacted with ${r.name}: ${type}.`, 5); save(); res.json(r); });
// Organizations, contracts and wallet.
app.get('/api/organizations', (_q, res) => res.json(state.organizations));
app.post('/api/organizations', (req, res) => { const { name, type, sector } = req.body; if (!name || !type || !sectors.includes(sector))
    return res.status(400).json({ error: 'name, type y sector requeridos' }); const o = { id: id(), name, type, sector, budget: Number(req.body.budget) || 0, currency: req.body.currency || 'GBP', reputation: 50, worldId: state.world.id }; state.organizations.unshift(o); save(); res.status(201).json(o); });
app.get('/api/contracts', (_q, res) => res.json(state.contracts));
app.post('/api/contracts', (req, res) => { const { organizationId, title, amount } = req.body; const org = state.organizations.find(o => o.id === organizationId); if (!org || !title || !Number.isFinite(Number(amount)) || Number(amount) < 0)
    return res.status(400).json({ error: 'Contrato inválido' }); const c = { id: id(), organizationId, title, amount: Number(amount), currency: org.currency, status: 'offered', deliverables: req.body.deliverables || [], startDate: req.body.startDate || null, endDate: req.body.endDate || null, createdAt: now() }; state.contracts.unshift(c); notify('contract', `Nueva oferta: ${title}`, c.id); save(); res.status(201).json(c); });
app.patch('/api/contracts/:id', (req, res) => { const c = state.contracts.find(x => x.id === req.params.id); if (!c)
    return res.status(404).json({ error: 'Contrato no encontrado' }); if (!['accepted', 'rejected', 'active', 'completed', 'cancelled'].includes(req.body.status))
    return res.status(400).json({ error: 'Estado inválido' }); c.status = req.body.status; if (c.status === 'accepted') {
    state.transactions.unshift({ id: id(), type: 'contract-accepted', amount: 0, currency: c.currency, description: `Contract accepted: ${c.title}`, createdAt: now() });
} event('contract', `Contract ${c.status}: ${c.title}`, `Contract status changed to ${c.status}.`); save(); res.json(c); });
app.get('/api/wallet', (req, res) => res.json({ currency: req.query.currency || 'GBP', transactions: state.transactions, balance: state.transactions.reduce((n, t) => n + (t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0), 0) }));
app.post('/api/wallet/transactions', (req, res) => { const { type, amount, description } = req.body; if (!['income', 'expense'].includes(type) || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || !description)
    return res.status(400).json({ error: 'Transacción inválida' }); const t = { id: id(), type, amount: Number(amount), currency: req.body.currency || 'GBP', description, createdAt: now() }; state.transactions.unshift(t); save(); res.status(201).json(t); });
// Shared worlds / multiplayer membership.
app.get('/api/world', (req, res) => res.json({ world: state.world, members: state.members }));
app.patch('/api/world', (req, res) => { state.world = { ...state.world, ...req.body, id: state.world.id }; save(); res.json(state.world); });
app.post('/api/world/invite', (req, res) => { const { username, role } = req.body; if (!username)
    return res.status(400).json({ error: 'username requerido' }); let u = state.users.find(x => x.username === username); if (!u) {
    u = { id: id(), username, email: null, passwordHash: '', createdAt: now() };
    state.users.push(u);
} if (state.members.some(m => m.userId === u.id))
    return res.status(409).json({ error: 'Usuario ya pertenece al mundo' }); const m = { id: id(), worldId: state.world.id, userId: u.id, role: role === 'editor' ? 'editor' : 'member', joinedAt: now() }; state.members.push(m); notify('invite', `${username} se ha unido al mundo`); save(); res.status(201).json({ member: m, user: { id: u.id, username: u.username } }); });
app.get('/api/world/members', (_q, res) => res.json(state.members.map(m => ({ ...m, user: state.users.find(u => u.id === m.userId) }))));
// Minimal local auth. Production deployments should replace this with managed OIDC.
app.post('/api/auth/register', (req, res) => { const { username, email, password } = req.body; if (!username || !email || !password || String(password).length < 10)
    return res.status(400).json({ error: 'username, email y contraseña de al menos 10 caracteres requeridos' }); if (state.users.some(u => u.email === email || u.username === username))
    return res.status(409).json({ error: 'Usuario o email ya existe' }); const salt = randomBytes(16).toString('hex'); const user = { id: id(), username, email, passwordHash: salt + ':' + scryptSync(password, salt, 64).toString('hex'), createdAt: now() }; state.users.push(user); state.members.push({ id: id(), worldId: state.world.id, userId: user.id, role: 'member' }); save(); const token = user.id + '.' + createHmac('sha256', process.env.LIFE_OS_SECRET || 'dev-only-change-me').update(user.id).digest('hex'); res.status(201).json({ token, user: { id: user.id, username, email } }); });
app.post('/api/auth/login', (req, res) => { const { email, password } = req.body; const user = state.users.find(u => u.email === email); if (!user?.passwordHash)
    return res.status(401).json({ error: 'Credenciales incorrectas' }); const [salt, hash] = user.passwordHash.split(':'); const actual = scryptSync(password, salt, 64); const expected = Buffer.from(hash, 'hex'); if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return res.status(401).json({ error: 'Credenciales incorrectas' }); const token = user.id + '.' + createHmac('sha256', process.env.LIFE_OS_SECRET || 'dev-only-change-me').update(user.id).digest('hex'); res.json({ token, user: { id: user.id, username: user.username, email } }); });
app.get('/api/calendar', (req, res) => res.json(state.calendar));
app.post('/api/calendar', (req, res) => { const { title, startsAt } = req.body; if (!title || !startsAt)
    return res.status(400).json({ error: 'title y startsAt requeridos' }); const e = { id: id(), title, startsAt, endsAt: req.body.endsAt || null, location: req.body.location || '', createdAt: now() }; state.calendar.unshift(e); save(); res.status(201).json(e); });
app.delete('/api/reset', (_q, res) => { state = structuredClone(initial); save(); res.json({ ok: true }); });
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Internal server error' }); });
const port = Number(process.env.PORT) || 4000;
app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`LIFE OS API v0.2.0 running on http://localhost:${port}`));
// Desktop mode: exit when the parent app closes our stdin.
if (process.env.LIFE_OS_PARENT_PIPE) {
    process.stdin.on('end', () => process.exit(0));
    process.stdin.resume();
}
