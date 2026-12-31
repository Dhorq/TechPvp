import { randomInt, randomUUID } from 'node:crypto';
import { LEVELS } from './questions.js';
import { store } from './store.js';

const MAX_PLAYERS = 6;
const PER_LEVEL = ['pg', 'isi', 'pg', 'isi', 'esai'];
const TOTAL = LEVELS.length * PER_LEVEL.length;
const SECONDS = { pg: 30, isi: 40, esai: 120 };
const REVEAL_SECONDS = { pg: 10, isi: 10, esai: 25 };
const GRACE_MS = 1500; // jawaban yang dikirim klien tepat saat waktu habis masih diterima
const ONLINE_MS = 12_000;
const LOBBY_TIMEOUT_MS = 120_000; // longgar: pemain HP sering pindah aplikasi untuk membagikan kode

const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Room hanya menyimpan posisi soal di bank, supaya datanya kecil.
function drawQuestions() {
  return LEVELS.flatMap(({ questions }, level) => {
    const pool = shuffle(questions.keys());
    return shuffle(PER_LEVEL).map(type => {
      const [id] = pool.splice(pool.findIndex(i => questions[i].type === type), 1);
      return { level, id, order: type === 'pg' ? shuffle(questions[id].options.keys()) : undefined };
    });
  });
}

function currentQuestion(room) {
  const { level, id, order } = room.questions[room.index];
  const q = LEVELS[level].questions[id];
  return { ...q, level, options: order?.map(i => q.options[i]), answer: q.options?.[0] };
}

const normalize = s => s.toLowerCase().replace(/[“”‘’']/g, '"').replace(/\s*\+\s*/g, '+')
  .replace(/\s+/g, ' ').trim().replace(/[.;]+$/, '');

// Mengembalikan nilai 0..1 dan, untuk esai, label rubrik yang terpenuhi.
export function grade(q, answer) {
  if (q.type === 'pg') return { ratio: answer === q.answer ? 1 : 0 };
  if (q.type === 'isi') return { ratio: q.accept.some(a => normalize(a) === normalize(answer)) ? 1 : 0 };
  // shortcut: esai dinilai dari kata kunci, tidak memahami makna; ganti dengan LLM/juri bila perlu akurat.
  const text = answer.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
  if (text.trim().split(' ').length < 8) return { ratio: 0, hits: [] };
  const hits = q.rubric.filter(([, ...keys]) => keys.some(k => text.includes(k))).map(([label]) => label);
  return { ratio: Math.min(1, hits.length / 3), hits };
}

const online = p => Date.now() - p.lastSeen < ONLINE_MS;
const hostOf = room => room.players.find(online) ?? room.players[0];

function setPhase(room, phase, seconds = 0) {
  room.phase = phase;
  room.duration = seconds * 1000;
  room.deadline = Date.now() + room.duration;
}

function ask(room) {
  for (const p of room.players) p.answer = p.result = null;
  setPhase(room, 'question', SECONDS[currentQuestion(room).type]);
}

function reveal(room) {
  const q = currentQuestion(room);
  const base = 100 * (q.level + 1);
  for (const p of room.players) {
    const { ratio, hits } = p.answer ? grade(q, p.answer.text) : { ratio: 0 };
    // Esai tanpa bonus kecepatan supaya pemain tidak terburu-buru menulis.
    const bonus = p.answer && q.type !== 'esai' ? 0.5 * p.answer.left / room.duration : 0;
    const points = Math.round(base * ratio * (1 + bonus));
    p.result = { ratio, hits, points };
    p.score += points;
    p.levels[q.level] += points;
  }
  setPhase(room, 'reveal', REVEAL_SECONDS[q.type]);
}

function advance(room) {
  if (++room.index < TOTAL) ask(room);
  else setPhase(room, 'final');
}

// Serverless tidak punya timer: setiap request memajukan permainan bila waktunya sudah lewat.
function settle(room) {
  const now = Date.now();
  if (room.phase === 'lobby') {
    room.players = room.players.filter(p => now - p.lastSeen < LOBBY_TIMEOUT_MS);
  } else if (room.phase === 'question') {
    if (now > room.deadline + GRACE_MS || room.players.every(p => p.answer || !online(p))) reveal(room);
  } else if (room.phase === 'reveal' && now > room.deadline) advance(room);
}

function view(room, me) {
  const inGame = room.phase === 'question' || room.phase === 'reveal';
  const q = inGame && currentQuestion(room);
  return {
    code: room.code, rev: room.rev, phase: room.phase, me: me.seat, host: hostOf(room).seat, max: MAX_PLAYERS,
    levels: LEVELS.map(l => l.name), perLevel: PER_LEVEL.length,
    players: room.players.map(p => ({
      seat: p.seat, name: p.name, score: p.score, levels: p.levels, online: online(p), answered: !!p.answer,
    })),
    ...(inGame && {
      index: room.index, total: TOTAL, level: q.level,
      left: Math.max(0, room.deadline - Date.now()), duration: room.duration,
      question: { type: q.type, text: q.text, options: q.options },
      mine: me.answer?.text ?? null,
    }),
    ...(room.phase === 'reveal' && {
      reveal: {
        answer: q.type === 'pg' ? q.answer : q.type === 'isi' ? q.accept[0] : q.model,
        why: q.why, rubric: q.rubric?.map(r => r[0]),
        results: room.players.map(p => ({ seat: p.seat, name: p.name, text: p.answer?.text ?? null, ...p.result })),
      },
    }),
  };
}

function addPlayer(room, rawName) {
  const name = String(rawName ?? '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!name) fail('Isi nama dulu.');
  if (room.phase !== 'lobby') fail('Permainan di room ini sudah dimulai.');
  if (room.players.length >= MAX_PLAYERS) fail(`Room penuh, maksimal ${MAX_PLAYERS} pemain.`);
  if (room.players.some(p => p.name.toLowerCase() === name.toLowerCase())) fail('Nama itu sudah dipakai di room ini.');
  let seat = 0;
  while (room.players.some(p => p.seat === seat)) seat++;
  const player = { token: randomUUID(), seat, name, score: 0, levels: LEVELS.map(() => 0), answer: null, result: null, lastSeen: Date.now() };
  room.players.push(player);
  return player;
}

function requireHost(room, player) {
  if (hostOf(room) !== player) fail('Hanya host yang bisa melakukan ini.', 403);
}

const actions = {
  state() {},
  start(room, player) {
    requireHost(room, player);
    if (room.phase !== 'lobby') fail('Permainan sudah dimulai.');
    if (room.players.length < 2) fail('Butuh minimal 2 pemain.');
    room.questions = drawQuestions();
    room.index = 0;
    ask(room);
  },
  answer(room, player, { text, index }) {
    if (room.phase !== 'question' || index !== room.index) fail('Waktu untuk soal ini sudah habis.');
    if (player.answer) fail('Jawabanmu sudah terkirim.');
    if (typeof text !== 'string' || !text.trim()) fail('Jawaban masih kosong.');
    player.answer = { text: text.trim().slice(0, 1500), left: Math.max(0, room.deadline - Date.now()) };
    settle(room);
  },
  next(room, player, { index }) {
    requireHost(room, player);
    // Klik host bisa kalah cepat dari pergantian otomatis; jangan sampai melompati soal.
    if (room.phase === 'reveal' && index === room.index) advance(room);
  },
  again(room, player) {
    requireHost(room, player);
    if (room.phase !== 'final') fail('Permainan belum selesai.');
    for (const p of room.players) Object.assign(p, { score: 0, levels: LEVELS.map(() => 0), answer: null, result: null });
    setPhase(room, 'lobby');
  },
  leave(room, player) {
    room.players = room.players.filter(p => p !== player);
  },
};

async function createRoom(name) {
  const room = { code: '', rev: 1, phase: 'lobby', players: [], questions: [], index: 0 };
  const player = addPlayer(room, name);
  do room.code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[randomInt(23)]).join('');
  while (!(await store.swap(room.code, '', JSON.stringify(room))));
  return { token: player.token, state: view(room, player) };
}

async function updateRoom(code, change, token) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const before = await store.get(code);
    if (!before) fail('Room tidak ditemukan. Periksa kodenya.', 404);
    const room = JSON.parse(before);
    const caller = room.players.find(p => p.token === token);
    if (token !== undefined && !caller) fail('Sesi berakhir.', 401);
    // Catat kehadiran sebelum settle supaya pemain yang baru kembali tidak dianggap terputus.
    // Dibatasi 4 detik supaya polling tidak selalu menulis ke Redis.
    if (caller && Date.now() - caller.lastSeen > 4000) caller.lastSeen = Date.now();
    settle(room);
    const player = change(room, caller) ?? caller;
    let after = JSON.stringify(room);
    if (after !== before) {
      room.rev++;
      after = room.players.length ? JSON.stringify(room) : '';
      if (!(await store.swap(code, before, after))) {
        await new Promise(r => setTimeout(r, randomInt(10, 60)));
        continue;
      }
    }
    return room.players.includes(player) ? { token: player.token, state: view(room, player) } : {};
  }
  fail('Server sibuk, coba lagi.', 503);
}

async function run(action, body) {
  if (action === 'create') return createRoom(body.name);
  const code = String(body.code ?? '').trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) fail('Kode room terdiri dari 4 huruf.');
  if (action === 'join') return updateRoom(code, room => addPlayer(room, body.name));
  if (!Object.hasOwn(actions, action)) fail('Tidak ditemukan.', 404);
  return updateRoom(code, (room, player) => { actions[action](room, player, body); }, String(body.token));
}

export async function handle(action, rawBody) {
  try {
    if (rawBody.length > 20_000) fail('Data terlalu besar.', 413);
    let body;
    try { body = Object(JSON.parse(rawBody)); } catch { fail('JSON tidak valid.'); }
    return { status: 200, body: await run(action, body) };
  } catch (e) {
    if (!e.status) console.error(e);
    return { status: e.status ?? 500, body: { error: e.status ? e.message : 'Terjadi kesalahan di server.' } };
  }
}
