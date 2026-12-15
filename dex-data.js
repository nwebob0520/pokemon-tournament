/* Pokédex data, regions, type styling and PokeAPI helpers (UMD) */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DexData = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const COOL_POKEMON = [
    3, 6, 9, 25, 35, 38, 39, 59, 65, 68, 94, 123, 130, 131, 133, 134, 135, 136, 143, 144, 145, 146, 149, 150, 151,
    154, 157, 160, 172, 175, 184, 196, 197, 208, 212, 214, 229, 230, 243, 244, 245, 248, 249, 250, 251,
    254, 257, 260, 282, 306, 330, 350, 359, 373, 376, 380, 381, 382, 383, 384, 385, 386,
    389, 392, 395, 398, 405, 445, 447, 448, 461, 468, 470, 471, 475, 483, 484, 487, 491, 493,
    494, 497, 500, 503, 530, 553, 571, 609, 612, 625, 637, 643, 644, 646,
    655, 658, 663, 681, 700, 706, 715, 716, 717, 718, 724, 727, 730, 745, 778, 786, 791, 792, 800, 807,
    812, 815, 818, 823, 849, 858, 861, 887, 888, 889, 890, 892,
    908, 911, 914, 936, 937, 959, 964, 979, 980, 998, 1007, 1008,
  ];

  const FAVORITE_IDS = [1, 4, 7, 25, 133, 150, 151, 94, 384, 658, 197, 959, 448, 445, 249, 6, 9, 3, 282, 143, 149, 130, 131, 39, 700, 778,
    152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912];

  const REGIONS = [
    { key: 'favorites', label: 'Fan Favorites', gen: 'Starters & Stars', badge: 'from-pink-500 to-rose-500', icon: 25 },
    { key: 'kanto', label: 'Kanto', gen: 'Gen I (1-151)', start: 1, end: 151, badge: 'from-red-500 to-orange-500', icon: 6 },
    { key: 'johto', label: 'Johto', gen: 'Gen II (152-251)', start: 152, end: 251, badge: 'from-amber-400 to-yellow-600', icon: 249 },
    { key: 'hoenn', label: 'Hoenn', gen: 'Gen III (252-386)', start: 252, end: 386, badge: 'from-emerald-500 to-teal-600', icon: 384 },
    { key: 'sinnoh', label: 'Sinnoh', gen: 'Gen IV (387-493)', start: 387, end: 493, badge: 'from-blue-500 to-indigo-600', icon: 445 },
    { key: 'unova', label: 'Unova', gen: 'Gen V (494-649)', start: 494, end: 649, badge: 'from-slate-600 to-slate-800', icon: 644 },
    { key: 'kalos', label: 'Kalos', gen: 'Gen VI (650-721)', start: 650, end: 721, badge: 'from-sky-500 to-rose-500', icon: 658 },
    { key: 'alola', label: 'Alola', gen: 'Gen VII (722-809)', start: 722, end: 809, badge: 'from-orange-400 to-violet-600', icon: 778 },
    { key: 'galar', label: 'Galar', gen: 'Gen VIII (810-905)', start: 810, end: 905, badge: 'from-cyan-500 to-fuchsia-600', icon: 887 },
    { key: 'paldea', label: 'Paldea', gen: 'Gen IX (906-1025)', start: 906, end: 1025, badge: 'from-rose-600 to-purple-700', icon: 1007 },
    { key: 'special', label: 'Mega & G-Max', gen: 'Special Forms', badge: 'from-fuchsia-500 via-purple-600 to-amber-500', icon: 10034 },
    { key: 'regional', label: 'Regional Forms', gen: 'Alola · Galar · Hisui · Paldea', badge: 'from-teal-500 to-lime-600', icon: 10104 },
  ];

  const SPECIAL_FORMS_LIST = [
    ['charizard-mega-x', 10034, 'Mega Charizard X', '#0006-X'], ['charizard-mega-y', 10035, 'Mega Charizard Y', '#0006-Y'],
    ['venusaur-mega', 10033, 'Mega Venusaur', '#0003-M'], ['blastoise-mega', 10036, 'Mega Blastoise', '#0009-M'],
    ['gengar-mega', 10038, 'Mega Gengar', '#0094-M'], ['gyarados-mega', 10041, 'Mega Gyarados', '#0130-M'],
    ['mewtwo-mega-x', 10043, 'Mega Mewtwo X', '#0150-X'], ['mewtwo-mega-y', 10044, 'Mega Mewtwo Y', '#0150-Y'],
    ['scizor-mega', 10046, 'Mega Scizor', '#0212-M'], ['tyranitar-mega', 10049, 'Mega Tyranitar', '#0248-M'],
    ['blaziken-mega', 10050, 'Mega Blaziken', '#0257-M'], ['gardevoir-mega', 10051, 'Mega Gardevoir', '#0282-M'],
    ['sceptile-mega', 10065, 'Mega Sceptile', '#0254-M'], ['swampert-mega', 10064, 'Mega Swampert', '#0260-M'],
    ['salamence-mega', 10089, 'Mega Salamence', '#0373-M'], ['metagross-mega', 10076, 'Mega Metagross', '#0376-M'],
    ['rayquaza-mega', 10079, 'Mega Rayquaza', '#0384-M'], ['garchomp-mega', 10058, 'Mega Garchomp', '#0445-M'],
    ['lucario-mega', 10059, 'Mega Lucario', '#0448-M'], ['gallade-mega', 10068, 'Mega Gallade', '#0475-M'],
    ['charizard-gmax', 10196, 'G-Max Charizard', '#0006-G'], ['pikachu-gmax', 10199, 'G-Max Pikachu', '#0025-G'],
    ['eevee-gmax', 10205, 'G-Max Eevee', '#0133-G'], ['gengar-gmax', 10202, 'G-Max Gengar', '#0094-G'],
    ['snorlax-gmax', 10206, 'G-Max Snorlax', '#0143-G'], ['corviknight-gmax', 10212, 'G-Max Corviknight', '#0823-G'],
    ['toxtricity-amped-gmax', 10219, 'G-Max Toxtricity', '#0849-G'], ['urshifu-single-strike-gmax', 10226, 'G-Max Urshifu', '#0892-G'],
  ].map(([id, spriteId, label, num]) => ({ id, spriteId, label, num }));

  const REGIONAL_FORMS_LIST = [
    ['raichu-alola', 10100, 'Alolan Raichu', '#0026-A'], ['vulpix-alola', 10103, 'Alolan Vulpix', '#0037-A'],
    ['ninetales-alola', 10104, 'Alolan Ninetales', '#0038-A'], ['marowak-alola', 10115, 'Alolan Marowak', '#0105-A'],
    ['ponyta-galar', 10162, 'Galarian Ponyta', '#0077-G'], ['rapidash-galar', 10163, 'Galarian Rapidash', '#0078-G'],
    ['zigzagoon-galar', 10174, 'Galarian Zigzagoon', '#0263-G'], ['growlithe-hisui', 10229, 'Hisuian Growlithe', '#0058-H'],
    ['arcanine-hisui', 10230, 'Hisuian Arcanine', '#0059-H'], ['zorua-hisui', 10238, 'Hisuian Zorua', '#0570-H'],
    ['zoroark-hisui', 10239, 'Hisuian Zoroark', '#0571-H'], ['decidueye-hisui', 10244, 'Hisuian Decidueye', '#0724-H'],
    ['typhlosion-hisui', 10233, 'Hisuian Typhlosion', '#0157-H'], ['samurott-hisui', 10236, 'Hisuian Samurott', '#0503-H'],
    ['goodra-hisui', 10242, 'Hisuian Goodra', '#0706-H'], ['wooper-paldea', 10253, 'Paldean Wooper', '#0194-P'],
  ].map(([id, spriteId, label, num]) => ({ id, spriteId, label, num }));

  // Type styling. hex is used for borders/badges; gradients are built inline so both themes work.
  const TYPE_COLORS = {
    normal: { hex: '#a8a29e', emoji: '⚪' }, fire: { hex: '#f97316', emoji: '🔥' }, water: { hex: '#3b82f6', emoji: '💧' },
    electric: { hex: '#eab308', emoji: '⚡' }, grass: { hex: '#22c55e', emoji: '🌿' }, ice: { hex: '#22d3ee', emoji: '❄️' },
    fighting: { hex: '#dc2626', emoji: '🥊' }, poison: { hex: '#a855f7', emoji: '☠️' }, ground: { hex: '#ca8a04', emoji: '⛰️' },
    flying: { hex: '#818cf8', emoji: '🪶' }, psychic: { hex: '#ec4899', emoji: '🔮' }, bug: { hex: '#84cc16', emoji: '🐛' },
    rock: { hex: '#a8a29e', emoji: '🪨' }, ghost: { hex: '#7c3aed', emoji: '👻' }, dragon: { hex: '#4f46e5', emoji: '🐉' },
    dark: { hex: '#57534e', emoji: '🌙' }, steel: { hex: '#64748b', emoji: '⚙️' }, fairy: { hex: '#f472b6', emoji: '🧚' },
  };

  function typeHex(t) { return (TYPE_COLORS[t] || TYPE_COLORS.normal).hex; }
  // Gradient background style for 1 or 2 types (translucent so it works on light and dark themes)
  function typeGradient(types) {
    const a = typeHex((types || [])[0]);
    const b = typeHex((types || [])[1] || (types || [])[0]);
    return `linear-gradient(110deg, ${a}33, ${b}1a)`;
  }

  const FAMOUS_GYM_LEADERS = ['Ash:pikachu*', 'Misty:starmie', 'Brock:onix', 'Cynthia:garchomp-mega*',
    'Steven:metagross-mega*', 'Lance:dragonite', 'Leon:charizard-gmax*', 'N:zoroark'];
  const DEMO_KIDS = ['Leo', 'Maya', 'Lucas', 'Chloe', 'Ethan', 'Zoe', 'Noah', 'Mia'];

  const BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites';
  const FALLBACK_BALL = BASE + '/items/poke-ball.png';
  const getSpriteUrl = (id, shiny) => `${BASE}/pokemon/${shiny ? 'shiny/' : ''}${id}.png`;
  const getArtUrl = (id, shiny) => `${BASE}/pokemon/other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`;
  const getCryUrl = (id) => `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;

  // Turn what a kid typed ("shiny alolan vulpix", "charizard mega x", "leon gmax*") into a PokeAPI query.
  function normalizePokemonQuery(raw) {
    let q = String(raw == null ? '' : raw).trim().toLowerCase();
    let inlineShiny = false;
    if (/[*✨]+$/.test(q)) { inlineShiny = true; q = q.replace(/[*✨]+$/g, '').trim(); }
    if (/^shiny\s+/.test(q)) { inlineShiny = true; q = q.replace(/^shiny\s+/, '').trim(); }
    if (q === '' || /^\d+$/.test(q)) return { apiQuery: q, inlineShiny };
    let tokens = q.split(/[\s-]+/).filter(Boolean);
    const regionMap = { alolan: 'alola', alola: 'alola', galarian: 'galar', galar: 'galar', hisuian: 'hisui', hisui: 'hisui', paldean: 'paldea', paldea: 'paldea' };
    let suffix = '';
    const ri = tokens.findIndex((t) => regionMap[t]);
    if (ri >= 0) { suffix = '-' + regionMap[tokens[ri]]; tokens.splice(ri, 1); }
    const mi = tokens.indexOf('mega');
    if (mi >= 0) {
      tokens.splice(mi, 1);
      const last = tokens[tokens.length - 1];
      if ((last === 'x' || last === 'y') && tokens.length > 1) { tokens.pop(); suffix += '-mega-' + last; } else suffix += '-mega';
    }
    const gi = tokens.findIndex((t) => t === 'gmax' || t === 'vmax' || t === 'gigantamax');
    if (gi >= 0) { tokens.splice(gi, 1); suffix += '-gmax'; }
    return { apiQuery: tokens.join('-') + suffix, inlineShiny };
  }

  function pickUnusedId(usedIds = [], rng = Math.random) {
    let pool = COOL_POKEMON.filter((id) => !usedIds.includes(id));
    if (pool.length === 0) pool = COOL_POKEMON;
    return pool[Math.floor(rng() * pool.length)];
  }

  function buildLocal(id, name, types, isShiny) {
    return {
      id, dexId: id, name, types, isShiny: !!isShiny,
      normalSprite: getSpriteUrl(id, false), shinySprite: getSpriteUrl(id, true),
      normalArt: getArtUrl(id, false), shinyArt: getArtUrl(id, true),
      sprite: getSpriteUrl(id, isShiny), art: getArtUrl(id, isShiny), cryUrl: getCryUrl(id),
    };
  }

  async function fetchPokemonData(queryOrId, forceShiny = false, usedIds = []) {
    const { apiQuery, inlineShiny } = normalizePokemonQuery(queryOrId);
    const target = apiQuery || pickUnusedId(usedIds);
    const isShiny = !!(forceShiny || inlineShiny);
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 6500);
      const res = await fetch('https://pokeapi.co/api/v2/pokemon/' + target, { signal: ctl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('not found');
      const d = await res.json();
      const art = (d.sprites && d.sprites.other && d.sprites.other['official-artwork']) || {};
      const normalSprite = (d.sprites && d.sprites.front_default) || art.front_default || getSpriteUrl(25, false);
      const shinySprite = (d.sprites && d.sprites.front_shiny) || art.front_shiny || normalSprite;
      const normalArt = art.front_default || normalSprite;
      const shinyArt = art.front_shiny || shinySprite;
      const speciesId = d.species && d.species.url ? Number((d.species.url.match(/\/(\d+)\/?$/) || [])[1]) || d.id : d.id;
      return {
        id: d.id, dexId: speciesId, name: d.name.replace(/-/g, ' '),
        types: (d.types || []).map((t) => t.type.name), isShiny,
        normalSprite, shinySprite, normalArt, shinyArt,
        sprite: isShiny ? shinySprite : normalSprite, art: isShiny ? shinyArt : normalArt, cryUrl: getCryUrl(speciesId),
      };
    } catch (e) {
      if (apiQuery) { const r = await fetchPokemonData('', isShiny, usedIds); r.notFound = apiQuery; return r; }
      return buildLocal(25, 'pikachu', ['electric'], isShiny);
    }
  }

  return {
    COOL_POKEMON, FAVORITE_IDS, REGIONS, SPECIAL_FORMS_LIST, REGIONAL_FORMS_LIST, TYPE_COLORS, FAMOUS_GYM_LEADERS, DEMO_KIDS,
    FALLBACK_BALL, getSpriteUrl, getArtUrl, getCryUrl, typeHex, typeGradient, normalizePokemonQuery, pickUnusedId, fetchPokemonData,
  };
});
