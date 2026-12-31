// Worlds, AI-run characters and uploaded photos.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
const root = () => path.resolve(process.env.LIFE_OS_DATA_DIR || path.join(process.cwd(), 'data'));
const at = (...p) => path.join(root(), ...p);
const read = (f, d) => { try {
    return JSON.parse(fs.readFileSync(at(f), 'utf8'));
}
catch {
    return d;
} };
const write = (f, v) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), JSON.stringify(v)); };
const studio = () => read('studio.json', { cast: [], photos: [] });
const FILES = ['life-os.json', 'shop.json', 'studio.json'];
export function studioRoutes(app, hooks) {
    FILES[0] = path.basename(hooks.stateFile);
    const list = () => { const l = read('worlds.json', []); const w = hooks.current().world; const i = l.findIndex(x => x.id === w.id); if (i < 0)
        l.push({ id: w.id, name: w.name });
    else
        l[i].name = w.name; write('worlds.json', l); return l; };
    const stash = () => { hooks.flush(); const dir = at('worlds', hooks.current().world.id); fs.mkdirSync(dir, { recursive: true }); for (const f of FILES)
        if (fs.existsSync(at(f)))
            fs.copyFileSync(at(f), path.join(dir, f)); };
    const view = () => ({ worlds: list(), active: hooks.current().world, character: hooks.current().character, ...studio() });
    app.get('/api/studio', (_q, res) => res.json(view()));
    app.post('/api/worlds', (req, res) => {
        const name = String(req.body.name || '').trim();
        if (!name || !req.body.character?.name)
            return res.status(400).json({ error: 'Falta el nombre del mundo o del personaje.' });
        list();
        stash();
        for (const f of FILES)
            fs.rmSync(at(f), { force: true });
        hooks.reset(name, req.body.character);
        hooks.reload();
        res.json(view());
    });
    app.post('/api/worlds/:id/open', (req, res) => {
        const id = String(req.params.id);
        if (!list().some(w => w.id === id))
            return res.status(404).json({ error: 'Mundo no encontrado.' });
        if (id !== hooks.current().world.id) {
            stash();
            for (const f of FILES) {
                fs.rmSync(at(f), { force: true });
                if (fs.existsSync(at('worlds', id, f)))
                    fs.copyFileSync(at('worlds', id, f), at(f));
            }
            hooks.reload();
        }
        res.json(view());
    });
    app.delete('/api/worlds/:id', (req, res) => {
        const id = String(req.params.id);
        const l = list();
        if (id === hooks.current().world.id || !l.some(w => w.id === id))
            return res.status(400).json({ error: 'No puedes borrar el mundo abierto.' });
        fs.rmSync(at('worlds', id), { recursive: true, force: true });
        write('worlds.json', l.filter(w => w.id !== id));
        res.json(view());
    });
    app.post('/api/cast', (req, res) => {
        const name = String(req.body.name || '').trim();
        const s = studio();
        if (!name || s.cast.some(c => c.name === name))
            return res.status(400).json({ error: 'Nombre vacío o repetido.' });
        s.cast.push({ name, role: String(req.body.role || '') });
        write('studio.json', s);
        hooks.hello(name);
        res.json(view());
    });
    app.post('/api/media', express.raw({ type: 'image/jpeg', limit: '3mb' }), (req, res) => {
        const owner = String(req.query.owner || '');
        const b = req.body;
        if (!owner || !Buffer.isBuffer(b) || b[0] !== 0xff || b[1] !== 0xd8)
            return res.status(400).json({ error: 'Imagen no válida.' });
        const id = randomUUID();
        fs.mkdirSync(at('media'), { recursive: true });
        fs.writeFileSync(at('media', `${id}.jpg`), b);
        const s = studio();
        s.photos.push({ id, owner });
        write('studio.json', s);
        res.json(view());
    });
    app.get('/api/media/:id', (req, res) => {
        const id = String(req.params.id);
        if (!/^[0-9a-f-]{36}$/.test(id) || !fs.existsSync(at('media', `${id}.jpg`)))
            return res.sendStatus(404);
        res.type('image/jpeg').send(fs.readFileSync(at('media', `${id}.jpg`)));
    });
    const dump = (owner) => { const ids = studio().photos.filter(p => p.owner === owner).map(p => p.id).sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3)); if (ids.length)
        hooks.publish(owner, ids); };
    app.post('/api/dump', (req, res) => { dump(String(req.body.owner)); res.json(view()); });
    return () => { for (const c of studio().cast)
        if (Math.random() < 0.5)
            dump(c.name); };
}
