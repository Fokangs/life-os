import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Bookmark, Heart, Inbox, MessageCircle, Plus, Send, Share2 } from 'lucide-react';

const API = 'http://127.0.0.1:4000/api';
export const appViews = ['WhatsApp', 'Instagram', 'TikTok', 'Mail'];
const hue = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
const art = (s: string) => ({ background: `radial-gradient(circle at 30% 20%,hsl(${hue(s)} 80% 72%),transparent 55%),linear-gradient(150deg,hsl(${(hue(s) + 60) % 360} 65% 45%),hsl(${(hue(s) + 180) % 360} 55% 18%))` });
const Avatar = ({ name }: { name: string }) => <span className="ava" style={art(name)}>{name.slice(0, 1)}</span>;

export function AppView({ tab }: { tab: string }) {
  const [state, setState] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [who, setWho] = useState('');
  const [text, setText] = useState('');
  const [mail, setMail] = useState<any>(null);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [dm, setDm] = useState(false);
  const load = useCallback(async () => {
    try {
      const [s, m] = await Promise.all(['/state', '/messages'].map(p => fetch(API + p).then(r => r.json())));
      setState(s); setMessages(m); setError('');
    } catch { setError('Sin conexión. Reintentando…'); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]);
  if (!state) return <section className="app skeleton">{error}</section>;
  const posts: any[] = state.posts || [];
  const name = (p: any) => p.account?.name || p.authorName || p.account || p.author || 'LIFE OS';
  const like = (id: string) => <button className={liked[id] ? 'act liked' : 'act'} aria-label="Me gusta" aria-pressed={!!liked[id]} onClick={() => setLiked(l => ({ ...l, [id]: !l[id] }))}><Heart size={21} fill={liked[id] ? 'currentColor' : 'none'} /></button>;

  const prefix = tab === 'WhatsApp' ? 'direct-' : tab === 'Instagram' ? 'ig-' : 'tt-';
  const toggle = <button className="dm" onClick={() => { setDm(!dm); setWho(''); }}>{dm ? '← Volver' : 'Mensajes (DM)'}</button>;
  if (tab === 'WhatsApp' || (dm && tab !== 'Mail')) {
    const contacts: string[] = [...new Set<string>([...messages.map(m => String(m.conversationId)).filter(c => c.startsWith(prefix) && c !== 'direct-char-main').map(c => c.slice(prefix.length)), ...(tab === 'WhatsApp' ? (state.relationships || []).map((r: any) => r.name) : []), ...posts.map(name)].filter(Boolean))].slice(0, 20);
    const current = who || contacts[0] || 'Contacto';
    const thread = (c: string) => messages.filter(m => m.conversationId === prefix + c).reverse();
    const send = async (e: FormEvent) => {
      e.preventDefault(); if (!text.trim()) return;
      try {
        const r = await fetch(API + '/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipientId: current, conversationId: prefix + current, text }) });
        if (!r.ok) throw Error();
        setText(''); load();
      } catch { setError('No se pudo enviar.'); }
    };
    return <section className="app chat">
      <div className="list">{tab !== 'WhatsApp' && toggle}<h2>Chats</h2>{contacts.map(c => <button key={c} className={c === current ? 'row on' : 'row'} onClick={() => setWho(c)}><Avatar name={c} /><span><b>{c}</b><small>{thread(c).at(-1)?.text || 'Toca para escribir'}</small></span></button>)}</div>
      <div className="thread"><header><Avatar name={current} /><b>{current}</b><small>{error}</small></header>
        <div className="bubbles">{[...thread(current)].reverse().map(m => <p key={m.id} className={m.senderId === state.character.id ? 'mine' : ''}>{m.text}</p>)}</div>
        <form onSubmit={send}><input value={text} onChange={e => setText(e.target.value)} placeholder="Mensaje" aria-label="Mensaje" /><button aria-label="Enviar"><Send size={18} /></button></form></div>
    </section>;
  }
  if (tab === 'Instagram') return <section className="app photos">{toggle}
    <div className="stories">{[...new Set<string>(posts.map(name))].slice(0, 10).map(n => <span key={n}><i><Avatar name={n} /></i><small>{n}</small></span>)}</div>
    {posts.map(p => <article key={p.id}><header><Avatar name={name(p)} /><b>{name(p)}</b></header>
      {p.images ? <div className="carousel">{p.images.map((i: string) => <img key={i} src={`${API}/media/${i}`} alt={`Foto de ${name(p)}`} />)}</div> : <div className="pic" style={art(p.text)} onDoubleClick={() => setLiked(l => ({ ...l, [p.id]: true }))} />}
      <div className="actions">{like(p.id)}<MessageCircle size={21} /><Share2 size={21} /><Bookmark size={21} className="end" /></div><p><b>{name(p)}</b> {p.text}</p></article>)}
  </section>;
  if (tab === 'TikTok') return <section className="app videos">{toggle}{posts.map(p => <article key={p.id} style={art(p.text)}>
    {p.images && <img className="film" src={`${API}/media/${p.images[0]}`} alt="" />}
    <div className="caption"><b>@{name(p)}</b><p>{p.text}</p></div>
    <div className="rail"><span className="plus"><Avatar name={name(p)} /><Plus size={14} /></span>{like(p.id)}<MessageCircle size={24} /><Share2 size={24} /></div></article>)}</section>;
  const inbox: any[] = state.notifications || [];
  const open = mail || inbox[0];
  return <section className="app chat mail">
    <div className="list"><h2><Inbox size={18} /> Entrada</h2>{inbox.map(n => <button key={n.id} className={n.id === open?.id ? 'row on' : 'row'} onClick={() => setMail(n)}><span><b>{n.title}</b><small>{new Date(n.createdAt).toLocaleString()}</small></span></button>)}</div>
    <div className="thread reader">{open ? <><h2>{open.title}</h2><small>LIFE OS · {new Date(open.createdAt).toLocaleString()}</small><p>{open.body || open.text || open.title}</p></> : <p>No hay correos todavía.</p>}</div>
  </section>;
}
