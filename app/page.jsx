'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Bot, { COLORS } from './Bot';

const TYPES = { pg: 'Pilihan ganda', isi: 'Isian', esai: 'Esai' };
const fmt = n => n.toLocaleString('id-ID');

async function request(action, body) {
  let r, data;
  try {
    r = await fetch(`/api/${action}`, { method: 'POST', body: JSON.stringify(body) });
    data = await r.json();
  } catch {
    throw new Error('Server tidak bisa dihubungi. Mencoba lagi…');
  }
  if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
  return data;
}

export default function Page() {
  const [session, setSession] = useState(); // undefined: belum dibaca, null: belum masuk room
  const [game, setGame] = useState(null);
  const [error, setError] = useState('');

  const enter = useCallback(next => {
    if (next) sessionStorage.session = JSON.stringify(next);
    else sessionStorage.removeItem('session');
    setSession(next);
    setGame(null);
  }, []);

  useEffect(() => { setSession(JSON.parse(sessionStorage.session ?? 'null')); }, []);

  // Respons lama bisa datang setelah respons baru, jadi rev yang mundur diabaikan.
  const receive = useCallback(({ state }) => {
    if (!state) return;
    const deadline = performance.now() + (state.left ?? 0);
    setGame(old => (old && old.code === state.code && old.rev > state.rev ? old : { ...state, deadline }));
  }, []);

  const idle = game?.phase === 'lobby' || game?.phase === 'final';
  useEffect(() => {
    if (!session) return;
    let stopped = false, timer, failed = false;
    async function poll() {
      clearTimeout(timer);
      try {
        const data = await request('state', session);
        if (stopped) return;
        receive(data);
        if (failed) setError('');
        failed = false;
      } catch (e) {
        if (stopped) return;
        failed = true;
        setError(e.message);
        if (e.status === 401 || e.status === 404) {
          setError('Sesi berakhir atau room sudah ditutup.');
          return enter(null);
        }
      }
      clearTimeout(timer);
      timer = setTimeout(poll, idle ? 2000 : 1000);
    }
    const wake = () => { if (!document.hidden) poll(); };
    poll();
    document.addEventListener('visibilitychange', wake);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); };
  }, [session, idle, receive, enter]);

  const act = useCallback(async (action, body) => {
    try {
      receive(await request(action, { ...session, ...body }));
      setError('');
      return true;
    } catch (e) { setError(e.message); }
  }, [session, receive]);

  async function open(action, body) {
    try {
      const { token, state } = await request(action, body);
      setError('');
      enter({ code: state.code, token });
      receive({ state });
      history.replaceState(null, '', '/');
    } catch (e) { setError(e.message); }
  }

  async function leave() {
    const playing = game.phase === 'question' || game.phase === 'reveal';
    if (playing && !confirm('Keluar dari permainan? Skormu akan hilang.')) return;
    if (await act('leave')) enter(null);
  }

  useEffect(() => { scrollTo(0, 0); }, [game?.phase, game?.index]);

  if (session === undefined) return null;
  const alert = error && <p className="error" role="alert">{error}</p>;
  if (!session) return <Home open={open} alert={alert} />;
  if (!game) return <main className="wrap">{alert || <p className="dim">Menyambung ke room…</p>}</main>;

  const Screen = { lobby: Lobby, question: Question, reveal: Reveal, final: Final }[game.phase];
  return (
    <>
      <header className="top wrap">
        <b className="logo">TechPVP</b>
        <span className="mono dim">{game.code}</span>
        <button className="quiet" onClick={leave}>Keluar</button>
      </header>
      <main className="wrap">
        {alert}
        {game.phase !== 'lobby' && game.phase !== 'final' && <><Players game={game} /><Path game={game} /></>}
        <Screen key={`${game.phase}-${game.index}`} game={game} act={act} isHost={game.me === game.host} />
      </main>
    </>
  );
}

function Home({ open, alert }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setCode(new URLSearchParams(location.search).get('room')?.slice(0, 4).toUpperCase() ?? ''); }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    await (e.nativeEvent.submitter?.value === 'create' || !code ? open('create', { name }) : open('join', { name, code }));
    setBusy(false);
  }

  return (
    <main className="home wrap">
      <section>
        <b className="logo">TechPVP</b>
        <h1>Siapa paling paham teknologi?</h1>
        <p className="lead">Lawan sampai 5 teman dalam 25 soal, dari dasar komputer sampai arsitektur sistem.</p>
        <div className="crew">{COLORS.map((_, i) => <Bot key={i} seat={i} mood={i % 3 === 1 ? 'happy' : 'idle'} size={78} />)}</div>
      </section>
      <form className="card" onSubmit={submit}>
        {alert}
        <label>Nama kamu
          <input value={name} onChange={e => setName(e.target.value)} maxLength={16} required autoComplete="nickname" />
        </label>
        <label>Kode room dari teman
          <input className="mono code-input" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={4} pattern="[A-Z]{4}" title="4 huruf" autoComplete="off" />
        </label>
        <button className={code ? 'primary' : ''} disabled={busy || !code} value="join">Gabung ke room</button>
        <button className={code ? '' : 'primary'} disabled={busy} value="create" formNoValidate={!!name.trim()}>Buat room baru</button>
      </form>
    </main>
  );
}

function Players({ game }) {
  return (
    <ul className="players">
      {game.players.map(p => {
        const done = game.phase === 'question' && p.answered;
        return (
          <li key={p.seat} className={p.seat === game.me ? 'me' : ''}>
            <Bot seat={p.seat} mood={!p.online ? 'sleep' : done ? 'happy' : 'idle'} size={44} />
            <span className="name">{p.name}</span>
            <b>{fmt(p.score)}</b>
            <small>{!p.online ? 'Terputus' : done ? 'Terjawab' : game.phase === 'question' ? 'Berpikir' : ' '}</small>
          </li>
        );
      })}
    </ul>
  );
}

function Path({ game }) {
  const step = game.index % game.perLevel;
  return (
    <section>
      <ol className="path" aria-hidden="true">
        {game.levels.map((name, l) => {
          const part = l < game.level ? 1 : l > game.level ? 0 : (step + 1) / game.perLevel;
          return <li key={name} className={l < game.level ? 'done' : l === game.level ? 'now' : ''}><b>{l + 1}</b><i><u style={{ width: `${part * 100}%` }} /></i></li>;
        })}
      </ol>
      <p className="where"><b>Level {game.level + 1}: {game.levels[game.level]}</b><span className="dim">{TYPES[game.question.type]}, soal {step + 1} dari {game.perLevel}</span></p>
    </section>
  );
}

function Timer({ deadline, duration, urgent }) {
  const [left, setLeft] = useState(() => Math.max(0, deadline - performance.now()));
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, deadline - performance.now()));
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [deadline]);
  return (
    <div className={`timer ${urgent && left < 6000 ? 'low' : ''}`}>
      <div><i style={{ transform: `scaleX(${Math.min(1, left / duration)})` }} /></div>
      <span>{Math.ceil(left / 1000)} dtk</span>
    </div>
  );
}

function Prompt({ text }) {
  const [question, ...code] = text.split('\n\n');
  return <><h2>{question}</h2>{code.length > 0 && <pre tabIndex={0}>{code.join('\n\n')}</pre>}</>;
}

function Lobby({ game, act, isHost }) {
  const [copied, setCopied] = useState(false);
  const n = game.players.length;
  async function copy() {
    await navigator.clipboard.writeText(`${location.origin}/?room=${game.code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <>
      <section className="card invite">
        <div><p className="dim">Kode room</p><p className="big-code">{game.code}</p></div>
        {/* clipboard hanya tersedia di HTTPS atau localhost */}
        {navigator.clipboard && <button onClick={copy}>{copied ? 'Tautan tersalin' : 'Salin tautan undangan'}</button>}
      </section>
      <ul className="seats">
        {Array.from({ length: game.max }, (_, seat) => {
          const p = game.players.find(x => x.seat === seat);
          return p
            ? <li key={seat}><Bot seat={seat} mood={p.online ? 'happy' : 'sleep'} size={72} /><b>{p.name}</b><small>{!p.online ? 'Terputus' : seat === game.host ? 'Host' : seat === game.me ? 'Kamu' : 'Siap'}</small></li>
            : <li key={seat} className="empty"><small>Kursi kosong</small></li>;
        })}
      </ul>
      {isHost
        ? <button className="primary wide" disabled={n < 2} onClick={() => act('start')}>{n < 2 ? 'Menunggu pemain kedua' : `Mulai dengan ${n} pemain`}</button>
        : <p className="center">Menunggu host memulai permainan.</p>}
      <p className="dim center">Jawaban benar bernilai 100 poin di level 1 sampai 500 di level 5. Jawab cepat untuk bonus sampai 50%. Esai dinilai dari konsep yang kamu sebutkan, minimal 8 kata, tanpa bonus waktu.</p>
    </>
  );
}

function Question({ game, act }) {
  const { question: { type, text, options }, index, mine, deadline } = game;
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState(null);
  const latest = useRef('');
  const sent = useRef(false);
  latest.current = draft;

  const send = useCallback(async value => {
    if (sent.current) return;
    sent.current = true;
    setPicked(value);
    if (!(await act('answer', { index, text: value }))) { sent.current = false; setPicked(null); }
  }, [act, index]);

  // Draf dikirim otomatis saat waktu habis.
  useEffect(() => {
    if (type === 'pg' || mine != null) return;
    const id = setTimeout(() => { if (latest.current.trim()) send(latest.current); }, deadline - performance.now());
    return () => clearTimeout(id);
  }, [type, mine, deadline, send]);

  const answer = mine ?? picked;
  return (
    <section className="card">
      <Timer deadline={deadline} duration={game.duration} urgent />
      <Prompt text={text} />
      {type === 'pg' ? (
        <div className="options">
          {options.map((o, i) => (
            <button key={o} disabled={answer != null} className={o === answer ? 'picked' : ''} onClick={() => send(o)}>
              <span aria-hidden="true">{'ABCD'[i]}</span>{o}
            </button>
          ))}
        </div>
      ) : answer != null ? <p className="sent">{answer}</p> : (
        <form onSubmit={e => { e.preventDefault(); send(draft); }}>
          <label>Jawabanmu
            {type === 'esai'
              ? <textarea autoFocus value={draft} onChange={e => setDraft(e.target.value)} maxLength={1500} required />
              : <input autoFocus className="mono" value={draft} onChange={e => setDraft(e.target.value)} maxLength={1500} required autoComplete="off" autoCapitalize="off" spellCheck={false} />}
          </label>
          <button className="primary">Kirim jawaban</button>
        </form>
      )}
      <p className="dim" role="status">{mine != null ? 'Jawaban terkirim. Menunggu pemain lain.' : ''}</p>
    </section>
  );
}

function Reveal({ game, act, isHost }) {
  const { answer, why, rubric, results } = game.reveal;
  return (
    <section className="card">
      <Prompt text={game.question.text} />
      <div className="answer">
        <span>{rubric ? 'Contoh jawaban' : 'Jawaban benar'}</span>
        {rubric ? <p>{answer}</p> : <strong>{answer}</strong>}
        {why && <p>{why}</p>}
      </div>
      {rubric && <p className="dim">Sebutkan 3 konsep untuk nilai penuh: {rubric.join('; ')}.</p>}
      <ul className="results">
        {[...results].sort((a, b) => b.points - a.points).map(r => (
          <li key={r.seat}>
            <Bot seat={r.seat} mood={r.points ? 'happy' : 'sad'} size={44} />
            <div>
              <b>{r.name}</b>
              <p className={r.text == null ? 'dim' : ''}>{r.text ?? 'Tidak menjawab'}</p>
              {r.hits?.length > 0 && <p className="dim">Terpenuhi: {r.hits.join('; ')}</p>}
            </div>
            <b className={r.points ? 'yes' : 'no'}>+{fmt(r.points)}</b>
          </li>
        ))}
      </ul>
      <Timer deadline={game.deadline} duration={game.duration} />
      {isHost && <button className="primary" onClick={() => act('next', { index: game.index })}>{game.index === game.total - 1 ? 'Lihat hasil akhir' : 'Lanjut sekarang'}</button>}
    </section>
  );
}

function Final({ game, act, isHost }) {
  const rankOf = p => 1 + game.players.filter(x => x.score > p.score).length;
  const ranked = [...game.players].sort((a, b) => b.score - a.score);
  const winners = ranked.filter(p => rankOf(p) === 1);
  const podium = [ranked[1], ranked[0], ranked[2]].filter(Boolean);
  return (
    <>
      <h1 className="center">{winners.length > 1 ? `Seri: ${winners.map(p => p.name).join(' dan ')}` : `${winners[0].name} menang!`}</h1>
      <div className="podium" aria-hidden="true">
        {podium.map(p => (
          <div key={p.seat}>
            <Bot seat={p.seat} mood={rankOf(p) === 1 ? 'happy' : 'idle'} size={rankOf(p) === 1 ? 108 : 80} />
            <b className={`step r${rankOf(p)}`} style={{ background: COLORS[p.seat] }}>{rankOf(p)}</b>
          </div>
        ))}
      </div>
      <section className="card">
        <div className="scroll" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">#</th><th scope="col">Pemain</th><th scope="col">Total</th>{game.levels.map((l, i) => <th key={l} scope="col">Lv {i + 1}</th>)}</tr></thead>
            <tbody>{ranked.map(p => (
              <tr key={p.seat}><td>{rankOf(p)}</td><td>{p.name}</td><td><b>{fmt(p.score)}</b></td>{p.levels.map((n, i) => <td key={i}>{fmt(n)}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
        {isHost ? <button className="primary" onClick={() => act('again')}>Main lagi</button> : <p className="dim">Host bisa memulai permainan baru.</p>}
      </section>
    </>
  );
}
