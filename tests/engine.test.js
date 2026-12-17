const assert = require('assert');
const E = require('../tournament-engine.js');
const D = require('../dex-data.js');

const mkPlayers = (n) => Array.from({ length: n }, (_, i) => ({
  id: 'p' + (i + 1),
  name: 'Trainer' + (i + 1),
  dropped: false,
  pokemon: { id: 25 + i, name: 'poke' + (i + 1), types: ['electric'], isShiny: i === 4 },
}));

let seed = 42;
const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('ok -', name);
}

function playRound(rounds, ri) {
  let r = rounds;
  rounds[ri].forEach((m) => {
    if (m.result) return;
    const a = +m.p1.slice(1), b = +m.p2.slice(1);
    r = E.updateSwissMatchResult(r, ri, m.id, a < b ? 'p1' : 'p2');
  });
  return r;
}

function runSwiss(players, n) {
  let rounds = [];
  for (let i = 1; i <= n; i++) {
    rounds = [...rounds, E.generateNextSwissRound(players, rounds, i, rng)];
    rounds = playRound(rounds, i - 1);
  }
  return rounds;
}

function countRematches(rounds) {
  const seen = new Set();
  let dup = 0;
  rounds.flat().forEach((m) => {
    if (!m.p2) return;
    const k = [m.p1, m.p2].sort().join('|');
    if (seen.has(k)) dup++;
    seen.add(k);
  });
  return dup;
}

// --- DexData tests ---
test('DexData regions, special & regional forms are valid and unique', () => {
  assert.strictEqual(D.REGIONS.length, 12);
  const keys = D.REGIONS.map((r) => r.key);
  assert.strictEqual(new Set(keys).size, keys.length);
  assert(D.SPECIAL_FORMS_LIST.length >= 28);
  assert(D.REGIONAL_FORMS_LIST.length >= 16);
  const allFormIds = [...D.SPECIAL_FORMS_LIST, ...D.REGIONAL_FORMS_LIST].map((f) => f.id);
  assert.strictEqual(new Set(allFormIds).size, allFormIds.length);
  assert(D.getCryUrl(25).endsWith('/25.ogg'));
  assert(D.getArtUrl(6, true).includes('/shiny/6.png'));
});

test('DexData normalizePokemonQuery handles shiny, mega, gmax, and regional forms', () => {
  assert.deepStrictEqual(D.normalizePokemonQuery('pikachu*'), { apiQuery: 'pikachu', inlineShiny: true });
  assert.deepStrictEqual(D.normalizePokemonQuery('shiny charizard mega x'), { apiQuery: 'charizard-mega-x', inlineShiny: true });
  assert.deepStrictEqual(D.normalizePokemonQuery('garchomp mega'), { apiQuery: 'garchomp-mega', inlineShiny: false });
  assert.deepStrictEqual(D.normalizePokemonQuery('charizard gmax✨'), { apiQuery: 'charizard-gmax', inlineShiny: true });
  assert.deepStrictEqual(D.normalizePokemonQuery('alolan ninetales'), { apiQuery: 'ninetales-alola', inlineShiny: false });
  assert.deepStrictEqual(D.normalizePokemonQuery('hisuian zoroark*'), { apiQuery: 'zoroark-hisui', inlineShiny: true });
  assert.deepStrictEqual(D.normalizePokemonQuery('150'), { apiQuery: '150', inlineShiny: false });
});

test('DexData pickUnusedId avoids already used IDs', () => {
  const used = D.COOL_POKEMON.slice(0, D.COOL_POKEMON.length - 1);
  const lastId = D.COOL_POKEMON[D.COOL_POKEMON.length - 1];
  assert.strictEqual(D.pickUnusedId(used, rng), lastId);
});

// --- Swiss pairing tests ---
test('Round 1 pairs all active players and assigns 1 bye for odd counts', () => {
  const r8 = E.generateNextSwissRound(mkPlayers(8), [], 1, rng);
  assert.strictEqual(r8.length, 4);
  assert.deepStrictEqual(r8.map((m) => m.table), [1, 2, 3, 4]);

  const r7 = E.generateNextSwissRound(mkPlayers(7), [], 1, rng);
  assert.strictEqual(r7.length, 4);
  assert.strictEqual(r7.filter((m) => m.result === 'bye').length, 1);
  assert.strictEqual(r7[3].result, 'bye');
  assert.strictEqual(r7[3].table, 4);
});

test('8 players x3 rounds, 7 players x3 rounds, 9 players x4 rounds: zero rematches', () => {
  assert.strictEqual(countRematches(runSwiss(mkPlayers(8), 3)), 0);
  assert.strictEqual(countRematches(runSwiss(mkPlayers(7), 3)), 0);
  assert.strictEqual(countRematches(runSwiss(mkPlayers(9), 4)), 0);
});

test('Unavoidable rematch (4 players x 4 rounds) succeeds with minimal rematches', () => {
  const rounds = runSwiss(mkPlayers(4), 4);
  assert.strictEqual(rounds.length, 4);
  // First 3 rounds = 0 rematches (round robin); 4th round = 2 rematches (minimum possible)
  assert.strictEqual(countRematches(rounds.slice(0, 3)), 0);
  assert.strictEqual(countRematches(rounds), 2);
});

test('Byes rotate so no player gets a 2nd bye before everyone gets one', () => {
  const ps = mkPlayers(7);
  const rounds = runSwiss(ps, 4);
  const st = E.calculateStandings(ps, rounds);
  assert(st.every((p) => p.byes <= 1));
  assert.strictEqual(st.filter((p) => p.byes === 1).length, 4);
});

test('reshuffleRoundPairings rejects reported rounds and reshuffles unreported rounds', () => {
  const ps = mkPlayers(8);
  const r1 = E.generateNextSwissRound(ps, [], 1, rng);
  const okRes = E.reshuffleRoundPairings(ps, [r1], 0, rng);
  assert.strictEqual(okRes.ok, true);
  assert.strictEqual(okRes.rounds[0].length, 4);

  const reported = E.updateSwissMatchResult([r1], 0, r1[0].id, 'p1');
  const failRes = E.reshuffleRoundPairings(ps, reported, 0, rng);
  assert.strictEqual(failRes.ok, false);
});

test('shuffleRoundTablesOnly preserves exact opponents while renumbering tables 1..N', () => {
  const ps = mkPlayers(7);
  const r1 = E.generateNextSwissRound(ps, [], 1, rng);
  const beforePairs = r1.filter((m) => m.p2).map((m) => [m.p1, m.p2].sort().join('|')).sort();
  const after = E.shuffleRoundTablesOnly([r1], 0, rng)[0];
  const afterPairs = after.filter((m) => m.p2).map((m) => [m.p1, m.p2].sort().join('|')).sort();
  assert.deepStrictEqual(afterPairs, beforePairs);
  assert.deepStrictEqual(after.map((m) => m.table), [1, 2, 3, 4]);
  assert.strictEqual(after[3].result, 'bye');
});

test('Dropped player is excluded from future rounds while past record & OMW% remain', () => {
  let ps = mkPlayers(6);
  const r1 = runSwiss(ps, 1);
  ps = ps.map((p) => (p.id === 'p1' ? { ...p, dropped: true } : p));
  const r2 = E.generateNextSwissRound(ps, r1, 2, rng);
  assert(!r2.some((m) => m.p1 === 'p1' || m.p2 === 'p1'));
  assert.strictEqual(r2.filter((m) => m.result === 'bye').length, 1);
  const st = E.calculateStandings(ps, r1);
  const p1 = st.find((p) => p.id === 'p1');
  assert(p1.dropped && p1.wins + p1.losses + p1.ties === 1);
});

test('OMW% breaks ties toward the trainer with stronger opponents', () => {
  const ps = mkPlayers(6);
  const rounds = [[
    { id: 'a', table: 1, p1: 'p1', p2: 'p2', result: 'p1' },
    { id: 'b', table: 2, p1: 'p3', p2: 'p4', result: 'p1' },
    { id: 'c', table: 3, p1: 'p5', p2: 'p6', result: 'p1' },
  ], [
    { id: 'd', table: 1, p1: 'p2', p2: 'p5', result: 'p1' },
    { id: 'e', table: 2, p1: 'p4', p2: 'p6', result: 'p2' },
    { id: 'f', table: 3, p1: 'p1', p2: 'p3', result: 'tie' },
  ]];
  const st = E.calculateStandings(ps, rounds);
  const p1 = st.find((p) => p.id === 'p1');
  const p3 = st.find((p) => p.id === 'p3');
  assert.strictEqual(p1.points, p3.points);
  assert(p1.omw > p3.omw);
  assert(st.indexOf(p1) < st.indexOf(p3));
  assert.deepStrictEqual(p1.matchHistory, ['W', 'T']);
});

test('Swiss score reporting is immutable and toggles back to null on re-click', () => {
  const r = [E.generateNextSwissRound(mkPlayers(4), [], 1, rng)];
  const id = r[0][0].id;
  const a = E.updateSwissMatchResult(r, 0, id, 'p1');
  assert.strictEqual(a[0][0].result, 'p1');
  assert.strictEqual(r[0][0].result, null);
  assert.strictEqual(E.updateSwissMatchResult(a, 0, id, 'p1')[0][0].result, null);
});

// --- Bracket tests ---
function stand(n) { return E.calculateStandings(mkPlayers(n), []); }

test('Top 4 bracket: flipping SF1 winner updates only f1.p1 & thirdPlace.p1, clears stale finals & champion', () => {
  let b = E.createPlayoffBracket(stand(8), 4, true);
  b = E.updateBracketResult(b, 'semis', 'sf1', 'p1', '2-1');
  assert.strictEqual(b.finals[0].p1, 'p1');
  assert.strictEqual(b.semis[0].gameScore, '2-1');
  assert.strictEqual(b.thirdPlace[0].p1, 'p4');

  b = E.updateBracketResult(b, 'semis', 'sf2', 'p1', '2-0');
  b = E.updateBracketResult(b, 'finals', 'f1', 'p1', '2-0');
  assert.strictEqual(b.champion, 'p1');

  // Flip SF1 winner from p1 to p2 (p4)
  b = E.updateBracketResult(b, 'semis', 'sf1', 'p2', '2-1');
  assert.strictEqual(b.finals[0].p1, 'p4');
  assert.strictEqual(b.finals[0].p2, 'p2');
  assert.strictEqual(b.finals[0].result, null);
  assert.strictEqual(b.finals[0].gameScore, null);
  assert.strictEqual(b.champion, null);
  assert.strictEqual(b.thirdPlace[0].p1, 'p1');
  assert.strictEqual(b.thirdPlace[0].p2, 'p3');
});

test('Top 8 bracket seeds, progression, and cascading clear on QF flip', () => {
  let b = E.createPlayoffBracket(stand(10), 8, true);
  assert.deepStrictEqual(b.quarters.map((m) => `${m.p1}v${m.p2}`), ['p1vp8', 'p4vp5', 'p2vp7', 'p3vp6']);
  b = E.updateBracketResult(b, 'quarters', 'qf1', 'p1');
  b = E.updateBracketResult(b, 'quarters', 'qf2', 'p2');
  assert.strictEqual(b.semis[0].p1, 'p1');
  assert.strictEqual(b.semis[0].p2, 'p5');
  b = E.updateBracketResult(b, 'semis', 'sf1', 'p1');
  b = E.updateBracketResult(b, 'quarters', 'qf1', 'p2'); // flip QF1 -> clears SF1 and Finals p1
  assert.strictEqual(b.semis[0].p1, 'p8');
  assert.strictEqual(b.semis[0].result, null);
  assert.strictEqual(b.finals[0].p1, null);
});

test('Top 2 bracket, Swiss-only Hall of Fame, awards for every trainer, and summary text', () => {
  const ps = mkPlayers(6);
  const rounds = runSwiss(ps, 3);
  const st = E.calculateStandings(ps, rounds);

  let b2 = E.createPlayoffBracket(st, 2, false);
  b2 = E.updateBracketResult(b2, 'finals', 'f1', 'p2');
  assert.strictEqual(b2.champion, st[1].id);
  const pod = E.getFinalPodium(st, b2);
  assert.strictEqual(pod.first.id, st[1].id);
  assert.strictEqual(pod.second.id, st[0].id);
  assert.strictEqual(pod.third.id, st[2].id);

  const awards = E.computeAwards(st, b2);
  st.forEach((p) => assert(awards[p.id] && awards[p.id].title, 'missing award for ' + p.id));

  const swissHof = E.createSwissChampionBracket(st);
  assert.strictEqual(swissHof.champion, st[0].id);

  const summary = E.formatShareableSummary('Kids Cup', pod, st, { rounds: 3 });
  assert(summary.includes('🥇') && summary.includes('Kids Cup') && summary.includes(st[0].name));

  const logRows = E.buildMatchLogRows(ps, rounds, b2);
  // 6 players * 3 rounds = 9 swiss matches + 1 final = 10 rows
  assert.strictEqual(logRows.length, 10);
  assert.strictEqual(logRows.filter((r) => r.stage === 'Swiss').length, 9);
  assert.strictEqual(logRows.filter((r) => r.stage === 'Playoffs').length, 1);
  const csv = E.formatMatchLogCSV('Kids Cup', logRows);
  assert(csv.startsWith('Tournament,Stage,Round,Table,Trainer 1'));
  assert(csv.includes('Grand Championship'));
  const txt = E.formatMatchLogText('Kids Cup', logRows);
  assert(txt.includes('Round 1') && txt.includes('Winner:'));
});

console.log(`\n${passed} tests passed`);
