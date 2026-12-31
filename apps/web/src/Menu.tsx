import { FormEvent, useState } from 'react';
import App from './App';

const API = 'http://127.0.0.1:4000/api';
// Shrinks and re-encodes to JPEG, which also drops camera metadata.
async function jpeg(file: File) {
  const img = await createImageBitmap(file); const k = Math.min(1, 1080 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise<Blob>(ok => c.toBlob(b => ok(b!), 'image/jpeg', 0.85));
}

export function Root() {
  const [user, setUser] = useState(() => localStorage.getItem('profile') || '');
  const [screen, setScreen] = useState<'login' | 'menu' | 'new' | 'cast' | 'config' | 'game'>('login');
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [auto, setAuto] = useState({ enabled: true, minutes: 10 });
  async function call(path: string, method = 'GET', body?: object | Blob) {
    try {
      const blob = body instanceof Blob;
      const r = await fetch(API + path, { method, headers: body ? { 'Content-Type': blob ? 'image/jpeg' : 'application/json' } : undefined, body: blob ? body : body && JSON.stringify(body) });
      const d = await r.json(); if (!r.ok) throw Error(d.error);
      setMsg(''); return d;
    } catch (e) { setMsg((e as Error).message); return null; }
  }
  const sync = async (path = '/studio', method = 'GET', body?: object | Blob) => { const d = await call(path, method, body); if (d) setData(d); return d; };
  const values = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };

  if (screen === 'game') return <><App key={data?.active.id} /><button className="to-menu" onClick={async () => { await sync(); setScreen('menu'); }}>Menú</button></>;
  const back = <button className="dm" onClick={() => setScreen('menu')}>← Menú principal</button>;
  const upload = (owner: string) => <label className="file">Añadir fotos<input type="file" accept="image/*" multiple onChange={async e => { for (const f of [...(e.target.files || [])]) await sync('/media?owner=' + encodeURIComponent(owner), 'POST', await jpeg(f)); }} /></label>;

  return <main className="menu shop"><div className="panel">
    {screen === 'login' && <form className="stack" onSubmit={async e => { const v = values(e); if (await sync()) { localStorage.setItem('profile', v.user); setUser(v.user); setScreen('menu'); } }}>
      <h1>LIFE OS</h1><label>Tu perfil<input name="user" defaultValue={user} required /></label><button className="primary">Entrar</button></form>}
    {screen === 'menu' && data && <div className="stack"><h1>Hola, {user}</h1>
      <button className="primary" onClick={() => setScreen('game')}>Continuar en {data.active.name}</button>
      <button className="dm" onClick={() => setScreen('new')}>Crear mundo y personaje</button>
      <button className="dm" onClick={() => setScreen('cast')}>Personajes y fotos</button>
      <button className="dm" onClick={async () => { const a = await call('/auto'); if (a) setAuto(a); setScreen('config'); }}>Configurar mundo</button>
      <h3>Tus mundos</h3>{data.worlds.map((w: any) => <div className="line" key={w.id}><b>{w.name}</b>
        {w.id === data.active.id ? <small>abierto</small> : <><button className="dm" onClick={() => sync(`/worlds/${w.id}/open`, 'POST')}>Abrir</button>
          <details><summary>Borrar</summary><button className="dm" onClick={() => sync(`/worlds/${w.id}`, 'DELETE')}>Confirmar borrado</button></details></>}</div>)}
      <button className="dm" onClick={() => setScreen('login')}>Cerrar sesión</button></div>}
    {screen === 'new' && <form className="stack" onSubmit={async e => { const { world, ...c } = values(e); if (await sync('/worlds', 'POST', { name: world, character: { ...c, username: c.name.toLowerCase().replace(/\W/g, '') } })) setScreen('game'); }}>
      {back}<h2>Nuevo mundo</h2><label>Nombre del mundo<input name="world" required /></label><label>Tu personaje<input name="name" required /></label>
      <label>Ocupación<input name="occupation" required /></label><label>Ciudad<input name="city" /></label><label>Biografía<input name="bio" /></label><button className="primary">Crear</button></form>}
    {screen === 'cast' && data && <div className="stack">{back}<h2>{data.character.name} (tú)</h2>{upload(data.character.name)}
      <button className="dm" onClick={() => sync('/dump', 'POST', { owner: data.character.name })}>Publicar mis fotos</button>
      {[{ name: data.character.name }, ...data.cast].map((c: any, i: number) => <div key={c.name}>{i > 0 && <div className="line"><b>{c.name}</b><small>{c.role}</small>{upload(c.name)}</div>}
        <div className="thumbs">{data.photos.filter((p: any) => p.owner === c.name).map((p: any) => <img key={p.id} src={`${API}/media/${p.id}`} alt={`Foto de ${c.name}`} />)}</div></div>)}
      <form className="stack" onSubmit={async e => { const form = e.currentTarget; if (await sync('/cast', 'POST', values(e))) form.reset(); }}><h3>Nuevo personaje (lo maneja la IA)</h3>
        <label>Nombre<input name="name" required /></label><label>Quién es<input name="role" /></label><button className="primary">Añadir</button></form></div>}
    {screen === 'config' && data && <form className="stack" onSubmit={async e => { const v = values(e); if (await call('/auto', 'PUT', { enabled: v.auto === 'on', minutes: Number(v.minutes) }) && await call('/world', 'PATCH', { name: v.name, speed: Number(v.speed) })) { await sync(); setScreen('menu'); } }}>
      {back}<h2>Configurar mundo</h2><label>Nombre<input name="name" defaultValue={data.active.name} required /></label>
      <label>Días de juego por día real<input name="speed" type="number" min="0.1" max="30" step="0.1" defaultValue={data.active.speed} /></label><label><input type="checkbox" name="auto" defaultChecked={auto.enabled} /> IA autónoma (los personajes actúan solos)</label>
      <label>Una acción cada (minutos)<input name="minutes" type="number" min="1" max="120" defaultValue={auto.minutes} /></label><button className="primary">Guardar</button></form>}
    <p role="alert">{msg}</p></div></main>;
}
