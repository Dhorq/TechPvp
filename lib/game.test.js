import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './questions.js';
import { grade, handle } from './game.js';

const bank = LEVELS.flatMap(l => l.questions);
const post = async (action, body) => {
  const r = await handle(action, JSON.stringify(body));
  return { status: r.status, ...r.body };
};
const join = async n => {
  const host = await post('create', { name: 'P1' });
  const { code } = host.state;
  const tokens = [host.token];
  for (let i = 2; i <= n; i++) tokens.push((await post('join', { name: `P${i}`, code: code.toLowerCase() })).token);
  assert.ok(tokens.every(Boolean));
  return { code, tokens, state: async (t = tokens[0]) => (await post('state', { code, token: t })).state };
};

test('bank soal: 5 level, cukup soal, dan kunci lolos penilaiannya sendiri', () => {
  assert.equal(LEVELS.length, 5);
  assert.equal(new Set(bank.map(q => q.text.toLowerCase())).size, bank.length, 'soal tidak berulang');
  for (const { questions } of LEVELS) {
    const count = type => questions.filter(q => q.type === type).length;
    assert.ok(count('pg') >= 2 && count('isi') >= 2 && count('esai') >= 1);
  }
  for (const q of bank) {
    if (q.type === 'pg') assert.equal(new Set(q.options).size, 4, q.text);
    if (q.type === 'isi') for (const a of q.accept) assert.equal(grade(q, ` ${a.toUpperCase()} `).ratio, 1, a);
    if (q.type === 'esai') assert.equal(grade(q, q.model).ratio, 1, q.text);
    if (q.type !== 'pg') assert.equal(grade(q, 'xyz').ratio, 0);
  }
});

test('satu permainan penuh dengan 6 pemain yang menjawab bersamaan', async () => {
  const solo = await post('create', { name: 'A' });
  assert.equal((await post('start', { code: solo.state.code, token: solo.token })).status, 400, 'tidak bisa main sendirian');

  const { code, tokens, state } = await join(6);
  const [host] = tokens;
  assert.match((await post('join', { name: 'P7', code })).error, /penuh/);
  assert.equal((await post('start', { code, token: tokens[1] })).status, 403, 'hanya host');
  assert.equal((await post('state', { code, token: 'palsu' })).status, 401);
  assert.equal((await post('start', { code, token: host })).status, 200);

  for (let i = 0; i < 25; i++) {
    const s = await state();
    assert.equal(s.phase, 'question');
    assert.equal(s.index, i);
    assert.equal(s.level, Math.floor(i / 5));
    assert.equal(s.reveal, undefined);
    assert.ok(Object.keys(s.question).every(k => ['type', 'text', 'options'].includes(k)), 'kunci tidak bocor');
    const q = bank.find(x => x.text === s.question.text);
    const right = q.type === 'pg' ? q.options[0] : q.type === 'isi' ? q.accept[0] : q.model;
    const sent = await Promise.all(tokens.map(token => post('answer', { code, token, index: i, text: token === host ? right : 'salah' })));
    assert.ok(sent.every(r => r.status === 200), 'jawaban serentak tidak saling menimpa');
    const r = await state();
    assert.equal(r.phase, 'reveal');
    const base = 100 * (s.level + 1);
    assert.ok(r.reveal.results[0].points >= base && r.reveal.results[0].points <= base * 1.5);
    assert.ok(r.reveal.results.slice(1).every(x => x.points === 0 && x.text === 'salah'));
    await Promise.all([1, 2].map(() => post('next', { code, token: host, index: i })));
  }
  const final = await state();
  assert.equal(final.phase, 'final');
  assert.equal(final.players[0].score, final.players[0].levels.reduce((a, b) => a + b));
  assert.equal((await post('again', { code, token: host })).state.players[0].score, 0);
  for (const token of tokens) await post('leave', { code, token });
  assert.equal((await post('join', { name: 'X', code })).status, 404, 'room kosong dihapus');
});

test('waktu habis memajukan permainan, pemain terputus tidak menahan, dan host berpindah', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  const { code, tokens, state } = await join(3);
  await post('start', { code, token: tokens[0] });
  t.mock.timers.tick((await state(tokens[1])).duration + 500); // tipe soal pertama acak, jadi durasinya juga
  await state(tokens[1]);
  assert.equal((await post('answer', { code, token: tokens[1], index: 0, text: 'x' })).status, 200, 'masa tenggang');
  t.mock.timers.tick(1_500);
  assert.equal((await state(tokens[1])).phase, 'reveal');
  t.mock.timers.tick(25_001);
  const s = await state(tokens[1]);
  assert.deepEqual([s.phase, s.index, s.host], ['question', 1, 1]);
  assert.equal((await post('answer', { code, token: tokens[1], index: 1, text: 'x' })).state.phase, 'reveal');
});
