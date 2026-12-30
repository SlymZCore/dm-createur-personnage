/* État de l'assistant et tirages. Tout ce qui est déjà choisi est conservé :
 * chaque fonction `ensure…` ne complète que ce qui manque. */
import { STATS, RACES, PROFESSIONS, HOMELANDS, NAMES, STAT_CAP, SKILL_CAP } from "./data.mjs";
import { DEF, allowedRaces, allowedProfessions, allowedHomelands, autoChoices, autoPickup, autoProfession, autoStats, boundProfession, boundRace, checkChoices, checkSkills, checkStats, compatible, d, keyStats, magicReqs, methodStats, packageSkills, pick, pickupPoints, rollHomeland, rollStats, sample, skillCost, skillMethod, spent, statMethod, statTotal, statWeights } from "./rules.mjs";
import { completeLife, refreshLife } from "./lifepath.mjs";

export const newState = () => ({
  statMethod: null, skillMethod: null, statCustom: 65, profCustom: 44, pickupCustom: 12,
  race: null, profession: null, homeland: null, gender: null, age: null, name: "", img: "",
  choices: [], rolled: null, stats: {}, ranks: {}, pickup: {}, gear: [], magic: [], coin: null,
  life: { on: null, sel: {}, events: [], effects: [], rep: [], gear: [], contacts: [], finds: [], social: [] }
});

const official = keys => keys.filter(k => !k.startsWith("x:"));

/* ── Changements de choix : on ne garde que ce qui reste valable ─────── */
export function setRace(state, id) {
  const witcherChanged = !!RACES[state.race]?.witcher !== !!RACES[id]?.witcher, before = RACES[state.race]?.lifeTables ?? null;
  state.race = id;
  if (state.profession && !compatible(id, state.profession)) setProfession(state, null);
  if (!state.profession && boundProfession(id)) setProfession(state, boundProfession(id));
  if (state.homeland && !allowedHomelands(id).some(h => h.id === state.homeland)) state.homeland = null;
  const [lo, hi] = RACES[id].age;
  if (state.age != null && (witcherChanged || state.age > 300)) state.age = Math.min(hi, Math.max(lo, state.age));
  if (witcherChanged || before !== (RACES[id]?.lifeTables ?? null)) { state.life.sel = {}; state.life.events = []; }
  if (state.life.on) completeLife(state); else refreshLife(state);
}
export function setProfession(state, id) {
  if (state.profession === id) return;
  Object.assign(state, { profession: id, choices: PROFESSIONS[id]?.choices.map(() => []) ?? [], ranks: {}, pickup: {}, gear: [], magic: [], coin: null });
  const race = boundRace(id);
  if (race && state.race !== race) setRace(state, race);
  refreshLife(state);
}
export function setHomeland(state, id) { state.homeland = id; if (state.life.on) completeLife(state); }
export function setStatMethod(state, id) { if (state.statMethod !== id) Object.assign(state, { statMethod: id, rolled: null, stats: {} }); initStats(state); }
export function initStats(state) {
  if (Object.keys(state.stats).length || !state.statMethod || state.statMethod === "roll") return;
  for (const s of STATS) state.stats[s] = 0;
  const start = statMethod(state).points >= 45 ? 3 : 1;
  for (const s of methodStats(state)) state.stats[s] = start;
}
/** Place un dé sur une caractéristique, en échangeant avec celle qui le portait. */
export function placeDie(state, stat, value) {
  const other = STATS.find(s => s !== stat && state.stats[s] === value);
  if (!other) return;
  state.stats[other] = state.stats[stat]; state.stats[stat] = value;
}

/* ── Tirages unitaires ───────────────────────────────────────────────── */
export const randomRace = (state, opts, rng) => pick(official(allowedRaces(state.profession, opts)), rng);
export const randomProfession = (state, opts, rng) => pick(official(allowedProfessions(state.race, opts)), rng);
export function randomAge(state, rng = Math.random) { const [lo, hi] = RACES[state.race]?.age ?? [18, 50]; return lo + Math.floor(rng() * (hi - lo + 1)); }
export function nameCulture(state) {
  if (["elfe", "nain", "halfelin"].includes(state.race)) return state.race;
  const home = HOMELANDS.find(h => h.id === state.homeland);
  return home?.id === "skellige" ? "skellige" : home?.region === "nilfgaard" ? "nilfgaard" : "nordling";
}
export function randomName(state, rng = Math.random) {
  const n = NAMES[nameCulture(state)], g = state.gender === "f" ? "f" : "m";
  const surname = pick(n.s, rng).split("|");
  return `${pick(n[g], rng)} ${g === "f" ? surname.at(-1) : surname[0]}`;
}

/* ── Points ──────────────────────────────────────────────────────────── */
/** Dépense le reste sans retirer un seul point déjà placé. */
export function fillStats(state, rng = Math.random) {
  if (state.statMethod === "roll") { if (checkStats(state).length) state.stats = autoStats(state, rng); return; }
  const m = statMethod(state), list = methodStats(state);
  const untouched = new Set(list.map(s => state.stats[s])).size <= 1;
  if (untouched || statTotal(state) > m.points) { state.stats = autoStats(state, rng); return; }
  const w = statWeights(state, rng); for (const k of keyStats(state.profession)) w[k] *= 1.3;
  let left = m.points - statTotal(state);
  while (left > 0) {
    const best = list.filter(s => state.stats[s] < STAT_CAP).sort((a, b) => w[b] / state.stats[b] - w[a] / state.stats[a])[0];
    if (!best) break;
    state.stats[best]++; left--;
  }
}
export function fillSkills(state, { doubled = true, rng = Math.random, available = null } = {}) {
  const m = skillMethod(state), keys = [DEF, ...packageSkills(state)];
  const grow = (current, target, budget) => {             // rapproche les rangs actuels d'une répartition type
    const out = { ...current };
    let left = budget - spent(out, doubled);
    for (;;) {
      const open = Object.keys(target).filter(k => (out[k] ?? 0) < SKILL_CAP && skillCost(k, doubled) <= left);
      if (!open.length) return out;
      const best = open.sort((a, b) => (target[b] - (out[b] ?? 0)) - (target[a] - (out[a] ?? 0)))[0];
      out[best] = (out[best] ?? 0) + 1; left -= skillCost(best, doubled);
    }
  };
  const full = autoProfession(state, { doubled, rng });
  const current = Object.fromEntries(keys.map(k => [k, state.ranks[k] ?? 0]));
  const touched = keys.some(k => current[k] > 0) && spent(current, doubled) <= m.prof;
  if (touched) for (const k of keys) if (!current[k] && spent(current, doubled) + skillCost(k, doubled) <= m.prof) current[k] = 1;
  state.ranks = touched ? grow(current, full, m.prof) : full;
  const picks = Object.fromEntries(Object.entries(state.pickup).filter(([k, r]) => r > 0 && !keys.includes(k)));
  const budget = pickupPoints(state), auto = autoPickup({ ...state }, { doubled, rng, available });
  state.pickup = Object.keys(picks).length && spent(picks, doubled) <= budget ? grow(picks, { ...auto, ...picks }, budget) : auto;
  refreshLife(state);
}

/* ── Équipement et magie ─────────────────────────────────────────────── */
export function fillGear(state, rng = Math.random) {
  const prof = PROFESSIONS[state.profession], free = prof.gear.map((_, i) => i).filter(i => !state.gear.includes(i));
  state.gear.push(...sample(free, prof.pick - state.gear.length, rng));
}
export function fillMagic(state, candidates, rng = Math.random) {
  (PROFESSIONS[state.profession].magic ?? []).forEach((_, i) => {
    const req = magicReqs(state, candidates)[i];         // recalculé : un choix peut en ouvrir un autre
    const pool = candidates(req), have = (state.magic[i] ?? []).filter(id => pool.some(e => e.uuid === id));
    const free = pool.filter(e => !have.includes(e.uuid)).map(e => e.uuid);
    state.magic[i] = [...have, ...(req.all ? free : sample(free, req.n - have.length, rng))].slice(0, req.n);
  });
}

/**
 * Complète la fiche. `io` fournit les vrais jets : { stats(): number[9], coin(mult): number, candidates(req) }.
 */
export async function complete(state, { supplements = true, doubled = true, available = null, rng = Math.random, io = {} } = {}) {
  const opts = { supplements };
  if (!state.race) setRace(state, randomRace(state, opts, rng));
  if (!state.profession) setProfession(state, randomProfession(state, opts, rng));
  if (!state.homeland) state.homeland = rollHomeland(state.race, rng);
  state.gender ??= rng() < .5 ? "f" : "m";
  state.age ??= randomAge(state, rng);
  if (!state.name.trim()) state.name = randomName(state, rng);
  if (state.life.on !== false) { state.life.on = true; completeLife(state, rng); }
  if (checkChoices(state).length) {
    const auto = autoChoices(state, rng);
    state.choices = PROFESSIONS[state.profession].choices.map((c, i) => [...new Set([...(state.choices[i] ?? []), ...auto[i], ...c.options])].slice(0, c.choose));
  }
  if (state.statMethod === "roll" && !state.rolled) { state.rolled = await io.stats?.() ?? rollStats(rng); state.stats = {}; }
  initStats(state);
  if (checkStats(state).length) fillStats(state, rng);
  if (checkSkills(state, doubled).length) fillSkills(state, { doubled, rng, available });
  fillGear(state, rng);
  fillMagic(state, io.candidates ?? (() => []), rng);
  const mult = PROFESSIONS[state.profession].coin;
  state.coin ??= await io.coin?.(mult) ?? (d(6, rng) + d(6, rng)) * mult;
  refreshLife(state);
  return state;
}

/** Recommence tout, sauf la méthode choisie. */
export function reset(state) {
  const keep = (({ statMethod, skillMethod, statCustom, profCustom, pickupCustom }) => ({ statMethod, skillMethod, statCustom, profCustom, pickupCustom }))(state);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, newState(), keep);
}
