// Autonomous characters: while the app is open, one of them acts every few minutes.
import fs from 'node:fs';
import path from 'node:path';
import * as ai from './ai.js';
const file = () => path.join(process.env.LIFE_OS_DATA_DIR || path.join(process.cwd(), 'data'), 'auto.json');
const config = () => { try {
    return JSON.parse(fs.readFileSync(file(), 'utf8'));
}
catch {
    return { enabled: true, minutes: 10 };
} };
export function autonomy(app, hooks) {
    let busy = false;
    let last = Date.now();
    async function act() {
        const state = hooks.state();
        let names = [];
        for (const f of ['studio.json', 'shop.json'])
            try {
                const d = JSON.parse(fs.readFileSync(path.join(path.dirname(file()), f), 'utf8'));
                names.push(...(d.cast || []).map((c) => `${c.name}|${c.role}`), ...(d.owned || []).filter((i) => i.contact).map((i) => `${i.contact}|${i.name}`));
            }
            catch { /* nothing yet */ }
        if (!names.length)
            names = (state.relationships || []).map((r) => `${r.name}|`);
        if (!names.length)
            return;
        const [who, role] = names[Math.floor(Math.random() * names.length)].split('|');
        const world = state.world.id;
        const history = state.messages.filter((m) => String(m.conversationId).endsWith(`-${who}`)).slice(0, 6).reverse().map((m) => m.text);
        const out = await ai.askJson(`Eres ${who} ${role} en un juego de simulación. Decide tú qué hacer ahora: publicar en redes o escribir al jugador (${state.character.name}, ${state.character.occupation}). No repitas lo ya dicho: ${JSON.stringify(history)}. Fecha del juego: día ${state.world.simulationDay}. Formato {"action":"post|message|nothing","channel":"direct|ig|tt","text":""}`);
        if (hooks.state().world.id !== world || !out.text)
            return; // the player changed world meanwhile
        if (out.action === 'post')
            hooks.post(who, String(out.text));
        if (out.action === 'message')
            hooks.message(who, String(out.text), ['ig', 'tt'].includes(out.channel) ? out.channel : 'direct');
    }
    setInterval(async () => {
        const c = config();
        if (busy || !c.enabled || !ai.ready() || Date.now() - last < c.minutes * 60000)
            return;
        busy = true;
        try {
            await act();
        }
        catch (e) {
            console.error('autonomy:', e.message);
        }
        busy = false;
        last = Date.now();
    }, 15000);
    app.get('/api/auto', (_q, res) => res.json(config()));
    app.put('/api/auto', (req, res) => {
        const c = { enabled: Boolean(req.body.enabled), minutes: Math.min(120, Math.max(1, Number(req.body.minutes) || 10)) };
        fs.writeFileSync(file(), JSON.stringify(c));
        res.json(c);
    });
}
