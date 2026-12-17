/* Pure tournament engine: Swiss pairings, standings, playoff bracket, awards (UMD).
   Matches and brackets store PLAYER IDS; resolve them via standings. Nothing here mutates its inputs. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TournamentEngine = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const FLOOR = 0.33;

  function shuffleArray(items, rng = Math.random) {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function recommendedRounds(n) {
    if (n < 2) return 2;
    return Math.max(2, Math.min(6, Math.ceil(Math.log2(n))));
  }

  // ---------------- standings ----------------
  function calculateStandings(players, swissRounds) {
    const map = new Map();
    players.forEach((p, i) => map.set(p.id, {
      ...p, order: i, points: 0, wins: 0, losses: 0, ties: 0, byes: 0,
      matchCount: 0, nbPoints: 0, played: 0, opponents: [], matchHistory: [],
    }));
    (swissRounds || []).forEach((round) => round.forEach((m) => {
      if (!m.result) return;
      const a = map.get(m.p1);
      const b = m.p2 ? map.get(m.p2) : null;
      if (m.result === 'bye') {
        if (a) { a.points += 3; a.wins += 1; a.byes += 1; a.matchCount += 1; a.matchHistory.push('B'); }
        return;
      }
      if (!a || !b) return;
      a.matchCount++; b.matchCount++; a.played++; b.played++;
      a.opponents.push(b.id); b.opponents.push(a.id);
      if (m.result === 'p1') { a.points += 3; a.nbPoints += 3; a.wins++; b.losses++; a.matchHistory.push('W'); b.matchHistory.push('L'); }
      else if (m.result === 'p2') { b.points += 3; b.nbPoints += 3; b.wins++; a.losses++; b.matchHistory.push('W'); a.matchHistory.push('L'); }
      else if (m.result === 'tie') { a.points++; b.points++; a.nbPoints++; b.nbPoints++; a.ties++; b.ties++; a.matchHistory.push('T'); b.matchHistory.push('T'); }
    }));
    const list = [...map.values()];
    list.forEach((p) => {
      p.matchWinPct = p.played === 0 ? FLOOR : Math.min(1, Math.max(FLOOR, p.nbPoints / (p.played * 3)));
    });
    const avg = (arr) => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : FLOOR);
    list.forEach((p) => { p.omw = avg(p.opponents.map((id) => map.get(id).matchWinPct)); });
    list.forEach((p) => { p.oomw = avg(p.opponents.map((id) => map.get(id).omw)); });
    const eq = (x, y) => Math.abs(x - y) < 1e-6;
    return list.sort((x, y) =>
      y.points - x.points
      || (eq(x.omw, y.omw) ? 0 : y.omw - x.omw)
      || (eq(x.oomw, y.oomw) ? 0 : y.oomw - x.oomw)
      || y.wins - x.wins || x.order - y.order);
  }

  // ---------------- pairing ----------------
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }

  // Finds a pairing using at most `allowed` rematches. Returns null if impossible or over budget.
  function findPairing(ids, played, allowed) {
    let nodes = 0;
    function dfs(list, left) {
      if (list.length === 0) return [];
      if (++nodes > 150000) return null;
      const [first, ...rest] = list;
      for (let i = 0; i < rest.length; i++) {
        const other = rest[i];
        const rematch = played.has(pairKey(first, other));
        if (rematch && left === 0) continue;
        const remaining = rest.slice(0, i).concat(rest.slice(i + 1));
        const sub = dfs(remaining, rematch ? left - 1 : left);
        if (sub) return [[first, other], ...sub];
      }
      return null;
    }
    return dfs(ids, allowed);
  }

  function buildRound(players, priorRounds, roundNumber, rng) {
    const standings = calculateStandings(players, priorRounds);
    let active = standings.filter((p) => !p.dropped);
    if (priorRounds.length === 0) active = shuffleArray(active, rng);
    else {
      const groups = new Map();
      active.forEach((p) => { if (!groups.has(p.points)) groups.set(p.points, []); groups.get(p.points).push(p); });
      active = [...groups.keys()].sort((a, b) => b - a).flatMap((k) => shuffleArray(groups.get(k), rng));
    }
    const played = new Set();
    priorRounds.forEach((r) => r.forEach((m) => { if (m.p2) played.add(pairKey(m.p1, m.p2)); }));

    let byeId = null;
    let ids = active.map((p) => p.id);
    if (ids.length % 2 === 1) {
      const minByes = Math.min(...active.map((p) => p.byes));
      for (let i = active.length - 1; i >= 0; i--) {
        if (active[i].byes === minByes) { byeId = active[i].id; break; }
      }
      ids = ids.filter((id) => id !== byeId);
    }
    let pairs = null;
    for (let k = 0; k <= ids.length / 2 && !pairs; k++) pairs = findPairing(ids, played, k);
    if (!pairs) pairs = ids.reduce((acc, id, i) => (i % 2 ? acc : acc.concat([[id, ids[i + 1]]])), []);

    // shuffle table order and seats so nobody always sits at the same table / side
    const seated = shuffleArray(pairs, rng).map((pr) => (rng() < 0.5 ? pr : [pr[1], pr[0]]));
    const round = seated.map(([a, b], i) => ({ id: `r${roundNumber}_t${i + 1}`, table: i + 1, p1: a, p2: b, result: null }));
    if (byeId) round.push({ id: `r${roundNumber}_bye`, table: seated.length + 1, p1: byeId, p2: null, result: 'bye' });
    return round;
  }

  function generateNextSwissRound(players, swissRounds, roundNumber, rng = Math.random) {
    return buildRound(players, swissRounds || [], roundNumber, rng);
  }

  function reshuffleRoundPairings(players, swissRounds, roundIndex, rng = Math.random) {
    const round = swissRounds[roundIndex];
    if (!round) return { ok: false, reason: 'That round does not exist.' };
    if (round.some((m) => m.p2 && m.result)) {
      return { ok: false, reason: 'Scores are already reported in this round. Clear them first, or use Shuffle Tables Only.' };
    }
    const fresh = buildRound(players, swissRounds.slice(0, roundIndex), roundIndex + 1, rng);
    return { ok: true, rounds: swissRounds.map((r, i) => (i === roundIndex ? fresh : r)) };
  }

  function shuffleRoundTablesOnly(swissRounds, roundIndex, rng = Math.random) {
    const round = swissRounds[roundIndex];
    if (!round) return swissRounds;
    const real = round.filter((m) => m.p2);
    const byes = round.filter((m) => !m.p2);
    const shuffled = shuffleArray(real, rng).map((m, i) => {
      const swap = !m.result && rng() < 0.5;
      return { ...m, table: i + 1, p1: swap ? m.p2 : m.p1, p2: swap ? m.p1 : m.p2 };
    });
    const next = [...shuffled, ...byes.map((m, i) => ({ ...m, table: shuffled.length + i + 1 }))];
    return swissRounds.map((r, i) => (i === roundIndex ? next : r));
  }

  function updateSwissMatchResult(swissRounds, roundIndex, matchId, result) {
    return swissRounds.map((round, ri) => (ri !== roundIndex ? round : round.map((m) => {
      if (m.id !== matchId || m.result === 'bye') return m;
      return { ...m, result: m.result === result ? null : result };
    })));
  }

  // ---------------- playoff bracket ----------------
  function mk(id, label, p1, p2, seeds, extra) {
    return {
      id, label, p1: p1 || null, p2: p2 || null, p1Seed: seeds ? seeds[0] : null, p2Seed: seeds ? seeds[1] : null,
      result: null, gameScore: null,
      nextRoundKey: null, nextMatchId: null, nextSlot: null,
      loserRoundKey: null, loserMatchId: null, loserSlot: null, ...extra,
    };
  }

  function createPlayoffBracket(standings, topCut, includeThirdPlace = true) {
    let pool = standings.filter((p) => !p.dropped);
    if (pool.length < topCut) pool = standings;
    const cut = pool.slice(0, topCut).map((p) => p.id);
    const bracket = { topCut, quarters: [], semis: [], finals: [], thirdPlace: [],
      champion: null, runnerUp: null, thirdPlaceWinner: null, isSwissOnly: false };
    const third = includeThirdPlace && topCut >= 4;
    const finalM = mk('f1', 'Grand Championship');
    if (topCut === 2) {
      finalM.p1 = cut[0]; finalM.p2 = cut[1]; finalM.p1Seed = 1; finalM.p2Seed = 2;
    } else if (topCut === 4 || topCut === 8) {
      const sf1 = { nextRoundKey: 'finals', nextMatchId: 'f1', nextSlot: 'p1' };
      const sf2 = { nextRoundKey: 'finals', nextMatchId: 'f1', nextSlot: 'p2' };
      if (third) {
        Object.assign(sf1, { loserRoundKey: 'thirdPlace', loserMatchId: 'tp1', loserSlot: 'p1' });
        Object.assign(sf2, { loserRoundKey: 'thirdPlace', loserMatchId: 'tp1', loserSlot: 'p2' });
      }
      if (topCut === 4) {
        bracket.semis = [
          mk('sf1', 'Semifinal 1 (#1 vs #4)', cut[0], cut[3], [1, 4], sf1),
          mk('sf2', 'Semifinal 2 (#2 vs #3)', cut[1], cut[2], [2, 3], sf2),
        ];
      } else {
        const q = (n, a, b, mid, slot) => mk('qf' + n, `Quarterfinal ${n} (#${a + 1} vs #${b + 1})`, cut[a], cut[b], [a + 1, b + 1],
          { nextRoundKey: 'semis', nextMatchId: mid, nextSlot: slot });
        bracket.quarters = [q(1, 0, 7, 'sf1', 'p1'), q(2, 3, 4, 'sf1', 'p2'), q(3, 1, 6, 'sf2', 'p1'), q(4, 2, 5, 'sf2', 'p2')];
        bracket.semis = [mk('sf1', 'Semifinal 1', null, null, null, sf1), mk('sf2', 'Semifinal 2', null, null, null, sf2)];
      }
      if (third) bracket.thirdPlace = [mk('tp1', '🥉 3rd Place Bronze Match')];
    } else {
      throw new Error('topCut must be 2, 4 or 8');
    }
    bracket.finals = [finalM];
    return bracket;
  }

  function findMatch(b, key, id) { return (b[key] || []).find((m) => m.id === id); }

  function setSlot(b, key, id, slot, value) {
    const t = findMatch(b, key, id);
    if (!t || t[slot] === value) return;
    t[slot] = value;
    if (t.result) {
      t.result = null; t.gameScore = null;
      if (t.nextRoundKey) setSlot(b, t.nextRoundKey, t.nextMatchId, t.nextSlot, null);
      if (t.loserRoundKey) setSlot(b, t.loserRoundKey, t.loserMatchId, t.loserSlot, null);
    }
  }

  function deriveOutcome(b) {
    const f = b.finals[0];
    b.champion = f && f.result ? f[f.result] : null;
    b.runnerUp = f && f.result ? f[f.result === 'p1' ? 'p2' : 'p1'] : null;
    const t = b.thirdPlace[0];
    b.thirdPlaceWinner = t && t.result ? t[t.result] : null;
  }

  function updateBracketResult(bracket, roundKey, matchId, winnerKey, gameScore = null) {
    const b = JSON.parse(JSON.stringify(bracket));
    const m = findMatch(b, roundKey, matchId);
    if (!m || !m.p1 || !m.p2) return b;
    if (m.result === winnerKey) { // same winner: only the game score may change
      if (gameScore !== null) m.gameScore = gameScore;
      return b;
    }
    m.result = winnerKey;
    m.gameScore = gameScore;
    const winner = m[winnerKey];
    const loser = m[winnerKey === 'p1' ? 'p2' : 'p1'];
    if (m.nextRoundKey) setSlot(b, m.nextRoundKey, m.nextMatchId, m.nextSlot, winner);
    if (m.loserRoundKey) setSlot(b, m.loserRoundKey, m.loserMatchId, m.loserSlot, loser);
    deriveOutcome(b);
    return b;
  }

  function createSwissChampionBracket(standings) {
    return { isSwissOnly: true, topCut: 0, quarters: [], semis: [], finals: [], thirdPlace: [],
      champion: standings[0] ? standings[0].id : null, runnerUp: standings[1] ? standings[1].id : null,
      thirdPlaceWinner: standings[2] ? standings[2].id : null };
  }

  function getFinalPodium(standings, bracket) {
    const byId = new Map(standings.map((p) => [p.id, p]));
    if (bracket && bracket.champion) {
      const first = byId.get(bracket.champion) || null;
      const second = bracket.runnerUp ? byId.get(bracket.runnerUp) || null : null;
      let third = bracket.thirdPlaceWinner ? byId.get(bracket.thirdPlaceWinner) || null : null;
      if (!third) third = standings.find((p) => p !== first && p !== second && !p.dropped) || null;
      return { first, second, third };
    }
    return { first: standings[0] || null, second: standings[1] || null, third: standings[2] || null };
  }

  // ---------------- awards & summary ----------------
  function computeAwards(standings, bracket) {
    const podium = getFinalPodium(standings, bracket);
    const awards = {};
    if (podium.first) awards[podium.first.id] = { title: 'League Champion', icon: '👑', desc: 'Won the whole league!' };
    if (podium.second) awards[podium.second.id] = { title: 'Silver Challenger', icon: '🥈', desc: 'Fought all the way to the final.' };
    if (podium.third) awards[podium.third.id] = { title: 'Bronze Battler', icon: '🥉', desc: 'Earned a spot on the podium.' };
    const rest = standings.filter((p) => !awards[p.id]);
    const unbeaten = rest.filter((p) => p.played > 0 && p.losses === 0 && p.ties === 0);
    unbeaten.forEach((p) => { awards[p.id] = { title: 'Undefeated Ace', icon: '⭐', desc: 'Never lost a Swiss match!' }; });
    const slayerPool = rest.filter((p) => !awards[p.id] && p.played > 0);
    if (slayerPool.length) {
      const best = slayerPool.reduce((a, b) => (b.omw > a.omw ? b : a));
      awards[best.id] = { title: 'Giant Slayer', icon: '⚔️', desc: 'Faced the toughest opponents.' };
    }
    rest.forEach((p) => {
      if (awards[p.id]) return;
      if (p.pokemon && p.pokemon.isShiny) awards[p.id] = { title: 'Shiny Hunter', icon: '✨', desc: 'Partnered with a shiny Pokémon!' };
      else if (p.ties >= 2) awards[p.id] = { title: 'Draw Specialist', icon: '🤝', desc: 'Played many nail-biting draws.' };
      else if (p.wins > p.losses) awards[p.id] = { title: 'Rising Trainer', icon: '🔥', desc: 'Won more than they lost.' };
      else awards[p.id] = { title: 'Battle Spirit', icon: '💪', desc: 'Never gave up and had fun!' };
    });
    return awards;
  }

  function formatShareableSummary(title, podium, standings, settings) {
    const rec = (p) => `${p.wins}-${p.losses}-${p.ties}`;
    const line = (medal, p) => (p ? `${medal} ${p.name} & ${p.pokemon.name} (${p.points} pts, ${rec(p)})` : null);
    const out = [`🏆 ${title} — Results 🏆`, ''];
    [line('🥇', podium.first), line('🥈', podium.second), line('🥉', podium.third)].forEach((l) => l && out.push(l));
    out.push('', `Final standings (${settings && settings.rounds ? settings.rounds + ' Swiss rounds' : 'Swiss'}):`);
    standings.forEach((p, i) => out.push(`${i + 1}. ${p.name} — ${p.pokemon.name} — ${p.points} pts (${rec(p)})`));
    out.push('', 'Great battling, everyone! ⭐');
    return out.join('\n');
  }

  function buildMatchLogRows(players, swissRounds, bracket) {
    const byId = new Map((players || []).map((p) => [p.id, p]));
    const rows = [];
    (swissRounds || []).forEach((round, ri) => {
      round.forEach((m) => {
        const p1 = byId.get(m.p1);
        const p2 = m.p2 ? byId.get(m.p2) : null;
        let outcome = 'Pending', winner = '', loser = '';
        if (m.result === 'bye') { outcome = 'Bye'; winner = p1 ? p1.name : ''; }
        else if (m.result === 'p1') { outcome = 'Win'; winner = p1 ? p1.name : ''; loser = p2 ? p2.name : ''; }
        else if (m.result === 'p2') { outcome = 'Win'; winner = p2 ? p2.name : ''; loser = p1 ? p1.name : ''; }
        else if (m.result === 'tie') { outcome = 'Draw'; }
        rows.push({
          id: m.id, stage: 'Swiss', roundLabel: `Round ${ri + 1}`, table: m.table || '',
          p1Id: m.p1 || null, p1Name: p1 ? p1.name : 'TBD', p1Pokemon: p1?.pokemon?.name || '',
          p2Id: m.p2 || null, p2Name: p2 ? p2.name : (m.result === 'bye' ? 'BYE' : 'TBD'), p2Pokemon: p2?.pokemon?.name || '',
          result: m.result, outcome, winner, loser, gameScore: '',
        });
      });
    });
    if (bracket && !bracket.isSwissOnly) {
      const stages = [
        ['quarters', 'Quarterfinals'],
        ['semis', 'Semifinals'],
        ['thirdPlace', 'Bronze Match'],
        ['finals', 'Grand Championship'],
      ];
      stages.forEach(([key, stageLabel]) => {
        (bracket[key] || []).forEach((m) => {
          if (!m.p1 && !m.p2) return;
          const p1 = m.p1 ? byId.get(m.p1) : null;
          const p2 = m.p2 ? byId.get(m.p2) : null;
          const winner = m.result === 'p1' ? (p1?.name || '') : m.result === 'p2' ? (p2?.name || '') : '';
          const loser = m.result === 'p1' ? (p2?.name || '') : m.result === 'p2' ? (p1?.name || '') : '';
          rows.push({
            id: m.id, stage: 'Playoffs', roundLabel: m.label || stageLabel, table: stageLabel,
            p1Id: m.p1 || null, p1Name: p1 ? p1.name : 'TBD', p1Pokemon: p1?.pokemon?.name || '',
            p2Id: m.p2 || null, p2Name: p2 ? p2.name : 'TBD', p2Pokemon: p2?.pokemon?.name || '',
            result: m.result, outcome: m.result ? 'Win' : 'Pending', winner, loser, gameScore: m.gameScore || '',
          });
        });
      });
    }
    return rows;
  }

  function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function formatMatchLogCSV(title, rows) {
    const header = ['Tournament', 'Stage', 'Round', 'Table', 'Trainer 1', 'Partner 1', 'Trainer 2', 'Partner 2', 'Outcome', 'Winner', 'Loser', 'Score'];
    const lines = [header.map(csvCell).join(',')];
    (rows || []).forEach((r) => {
      lines.push([
        title, r.stage, r.roundLabel, r.table, r.p1Name, r.p1Pokemon,
        r.p2Name, r.p2Pokemon, r.outcome, r.winner, r.loser, r.gameScore,
      ].map(csvCell).join(','));
    });
    return lines.join('\r\n');
  }

  function formatMatchLogText(title, rows) {
    const out = [`📜 ${title} — Match History`, ''];
    let lastRound = '';
    (rows || []).forEach((r) => {
      const grp = `${r.stage === 'Playoffs' ? '🏆 ' : ''}${r.roundLabel}`;
      if (grp !== lastRound) {
        if (lastRound) out.push('');
        out.push(`=== ${grp} ===`);
        lastRound = grp;
      }
      const tbl = r.stage === 'Swiss' ? `Table ${r.table}: ` : '';
      if (r.outcome === 'Bye') out.push(`${tbl}${r.p1Name} — BYE (+3 pts)`);
      else if (r.outcome === 'Draw') out.push(`${tbl}${r.p1Name} vs ${r.p2Name} → Draw`);
      else if (r.outcome === 'Win') out.push(`${tbl}${r.p1Name} vs ${r.p2Name} → Winner: ${r.winner}${r.gameScore ? ` (${r.gameScore})` : ''}`);
      else out.push(`${tbl}${r.p1Name} vs ${r.p2Name} → Pending`);
    });
    return out.join('\n');
  }

  return {
    shuffleArray, recommendedRounds, calculateStandings, generateNextSwissRound, reshuffleRoundPairings,
    shuffleRoundTablesOnly, updateSwissMatchResult, createPlayoffBracket, updateBracketResult,
    createSwissChampionBracket, getFinalPodium, computeAwards, formatShareableSummary,
    buildMatchLogRows, formatMatchLogCSV, formatMatchLogText,
  };
});
