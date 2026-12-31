// OpenAI-compatible provider. The key stays in the local data folder and is never returned to the UI.
import fs from 'node:fs';
import path from 'node:path';

const file = () => path.join(process.env.LIFE_OS_DATA_DIR || path.join(process.cwd(), 'data'), 'ai.json');
type Config = { url: string; key: string; model: string };

export function config(): Config {
  let saved: Partial<Config> = {};
  try { saved = JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { /* not configured yet */ }
  return { url: saved.url ?? process.env.AI_BASE_URL ?? '', key: saved.key ?? process.env.AI_API_KEY ?? '', model: saved.model || process.env.AI_MODEL || 'gpt-4o-mini' };
}
export const ready = () => Boolean(config().url && config().key);
export const publicConfig = () => { const c = config(); return { url: c.url, model: c.model, hasKey: Boolean(c.key) }; };

export function saveConfig(b: Partial<Config>) {
  const old = config();
  const url = String(b.url ?? old.url).trim();
  if (url && !/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url)) throw new Error('La URL debe usar https (o localhost).');
  // A stored key is never sent to a different URL.
  const key = String(b.key || (url === old.url ? old.key : '')).trim();
  fs.writeFileSync(file(), JSON.stringify({ url, key, model: String(b.model || old.model).trim() }), { mode: 0o600 });
}

export async function askJson(prompt: string): Promise<any> {
  const c = config();
  const r = await fetch(c.url, {
    method: 'POST', signal: AbortSignal.timeout(300000),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${c.key}` },
    body: JSON.stringify({ model: c.model, messages: [{ role: 'system', content: 'Responde solo con JSON válido. Nunca presentes un rumor sin verificar como hecho.' }, { role: 'user', content: prompt }] })
  });
  if (!r.ok) throw new Error(`El proveedor de IA respondió ${r.status}`);
  const data: any = await r.json();
  return JSON.parse(String(data.choices?.[0]?.message?.content || '{}').replace(/^\s*```(json)?|```\s*$/g, ''));
}
