import { FormEvent, useEffect, useState } from 'react';

const API = 'http://127.0.0.1:4000/api/shop';
const eur = (n: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);

export function Shop() {
  const [db, setDb] = useState<any>(null);
  const [q, setQ] = useState('');
  const [start, setStart] = useState('2026-12-30');
  const [field, setField] = useState('deportista');
  const [isPublic, setPublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  async function call(path: string, body?: object, done = '') {
    setBusy(true);
    try {
      const r = await fetch(API + path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setDb(d); setToast(done);
    } catch (e) { setToast((e as Error).message); }
    setBusy(false);
  }
  useEffect(() => { call(''); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4000); return () => clearTimeout(t); }, [toast]);
  const note = <p className="toast" role="status">{toast}</p>;
  if (!db) return <section className="shop">Cargando…{note}</section>;
  if (!db.start) return <section className="shop"><form className="panel" onSubmit={e => { e.preventDefault(); call('/start', { balance: Number(q), start, field, isPublic }); setQ(''); }}>
    <h2>Tu punto de partida</h2>
    {db.balance === null && <label>Dinero inicial (€) <input type="number" min="0" required value={q} onChange={e => setQ(e.target.value)} /></label>}
    <label>Fecha de inicio <input type="date" required value={start} onChange={e => setStart(e.target.value)} /></label>
    <label>Ámbito <select value={field} onChange={e => setField(e.target.value)}>{['deportista', 'músico', 'modelo', 'creador', 'otro'].map(f => <option key={f}>{f}</option>)}</select></label>
    <label><input type="checkbox" checked={isPublic} onChange={e => setPublic(e.target.checked)} /> Soy una persona pública</label>
    <button className="primary">Empezar</button></form>{note}</section>;
  return <section className="shop">
    <h2>Saldo: {eur(db.balance)} · {db.followers.toLocaleString('es-ES')} seguidores</h2>
    <p>{db.today} · Reputación {db.reputation}/100</p>
    <div className="grid">{db.offers.filter((o: any) => !o.done).map((o: any) => <article className="panel" key={o.brand}><h3>{o.brand} ✓</h3><button className="primary" disabled={busy} onClick={() => call('/accept', { brand: o.brand }, 'Colaboración aceptada')}>Aceptar {eur(o.pay)}</button></article>)}</div>
    <form className="search" onSubmit={e => { e.preventDefault(); call('/search', { q }); }}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Busca cualquier producto o servicio" aria-label="Buscar en la tienda" />
      <button className="primary" disabled={busy}>{busy ? 'Buscando…' : q ? 'Buscar' : 'Recomendados'}</button></form>
    <div className="grid">{db.results.map((i: any) => <article className="panel" key={i.id}><small>{i.quality}</small><h3>{i.name}</h3><p>{i.description}</p><b>{eur(i.price)}{i.billing === 'compra' ? '' : ` / mes (${i.billing})`}</b>
      <button className="primary" disabled={busy || i.price > db.balance} onClick={() => call('/buy', { id: i.id }, `Has comprado ${i.name}`)}>{i.billing === 'sueldo' ? 'Contratar' : i.billing === 'alquiler' ? 'Alquilar' : 'Comprar'}</button>
      {i.billing === 'compra' && <button disabled={busy} onClick={() => call('/buy', { id: i.id, finance: true }, 'Financiado a 12 meses')}>12 cuotas de {eur(i.price * 1.08 / 12)}</button>}</article>)}</div>
    <h3>Tus propiedades</h3>
    <div className="grid">{db.owned.map((i: any) => <article className="panel" key={i.id}><h3>{i.name}</h3>{i.due && i.billing !== 'compra' && <small>Próximo pago: {i.due} · {eur(i.price)}</small>}
      <button className="primary" disabled={busy} onClick={() => call('/sell', { id: i.id }, 'Hecho')}>{i.billing === 'compra' || !i.billing ? `Vender por ${eur(i.price * 0.6)}` : i.billing === 'cuotas' ? 'Devolver' : 'Cancelar contrato'}</button></article>)}</div>
    {note}
  </section>;
}
