import { FormEvent, useEffect, useState } from 'react';

const API = 'http://127.0.0.1:4000/api/shop';
const eur = (n: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);

export function Shop() {
  const [db, setDb] = useState<any>(null);
  const [q, setQ] = useState('');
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
  if (db.balance === null) return <section className="shop"><form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); call('/start', { balance: Number(q) }); setQ(''); }}>
    <h2>¿Con cuánto dinero empiezas?</h2><input type="number" min="0" required value={q} onChange={e => setQ(e.target.value)} aria-label="Saldo inicial en euros" /><button className="primary">Empezar</button></form>{note}</section>;
  return <section className="shop">
    <h2>Saldo: {eur(db.balance)}</h2>
    <form className="search" onSubmit={e => { e.preventDefault(); call('/search', { q }); }}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Busca cualquier producto o servicio" aria-label="Buscar en la tienda" />
      <button className="primary" disabled={busy}>{busy ? 'Buscando…' : q ? 'Buscar' : 'Recomendados'}</button></form>
    <div className="grid">{db.results.map((i: any) => <article className="panel" key={i.id}><small>{i.quality}</small><h3>{i.name}</h3><p>{i.description}</p><b>{eur(i.price)}</b>
      <button className="primary" disabled={busy || i.price > db.balance} onClick={() => call('/buy', { id: i.id }, `Has comprado ${i.name}`)}>Comprar</button></article>)}</div>
    <h3>Tus propiedades</h3>
    <div className="grid">{db.owned.map((i: any) => <article className="panel" key={i.id}><h3>{i.name}</h3>
      <button className="primary" disabled={busy} onClick={() => call('/sell', { id: i.id }, `Vendido por ${eur(i.price * 0.6)}`)}>Vender por {eur(i.price * 0.6)}</button></article>)}</div>
    {note}
  </section>;
}
