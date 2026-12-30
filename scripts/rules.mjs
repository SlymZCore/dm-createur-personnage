/* Règles de création : coûts, plafonds, totaux et répartition automatique.
 * Fonctions pures, sans Foundry. `rng` renvoie un nombre dans [0, 1[. */
import { STATS, STAT_METHODS, SKILL_METHODS, SKILLS, RACES, PROFESSIONS, HOMELANDS, LANGUAGES, SKILL_CAP, STAT_CAP } from "./data.mjs";

export const DEF = "def";   // clé de la compétence exclusive dans les rangs

export const d = (n, rng = Math.random) => 1 + Math.floor(rng() * n);
export const pick = (list, rng = Math.random) => list[Math.floor(rng() * list.length)];
export function sample(list, n, rng = Math.random) {
  const rest = [...list], out = [];
  while (out.length < n && rest.length) out.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]);
  return out;
}
function weightedPick(entries, rng) {
  let roll = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [key, w] of entries) if ((roll -= w) < 0) return key;
  return entries.at(-1)?.[0];
}

/* ── Compatibilités (LdB p. 37, Seigneurs & Fiefs p. 9) ──────────────── */
export function compatible(raceId, profId) {
  const race = RACES[raceId], prof = PROFESSIONS[profId];
  if (!race || !prof) return true;
  if (!!race.witcher !== !!prof.witcher) return false;     // la race et la profession vont ensemble
  if ((race.bond ?? null) !== (prof.bond ?? null)) return false;   // idem pour une extension
  if (prof.magicUser && !race.magic) return false;         // magie : humains et elfes seulement
  return true;
}
export const allowedRaces = (profId, { supplements = true } = {}) =>
  Object.keys(RACES).filter(r => (supplements || !RACES[r].supplement) && compatible(r, profId));
export const allowedProfessions = (raceId, { supplements = true } = {}) =>
  Object.keys(PROFESSIONS).filter(p => (supplements || !PROFESSIONS[p].supplement) && compatible(raceId, p));
/** Profession (ou race) qui va obligatoirement avec celle-ci. */
export const boundProfession = raceId => { const r = RACES[raceId]; return r?.witcher ? "sorceleur" : r?.bond ? Object.keys(PROFESSIONS).find(p => PROFESSIONS[p].bond === r.bond) ?? null : null; };
export const boundRace = profId => { const p = PROFESSIONS[profId]; return p?.witcher ? "sorceleur" : p?.bond ? Object.keys(RACES).find(r => RACES[r].bond === p.bond) ?? null : null; };
export const allowedHomelands = raceId => HOMELANDS.filter(h => !h.races || h.races.includes(raceId));

/** Tirage de l'origine selon la p. 25. */
export function rollHomeland(raceId, rng = Math.random) {
  const elder = HOMELANDS.filter(h => h.races?.includes(raceId));
  if (elder.length && rng() < .5) return pick(elder, rng).id;
  const human = HOMELANDS.filter(h => !h.races);
  if (d(10, rng) % 2) return pick(human.filter(h => h.region === "nord"), rng).id;
  if (d(10, rng) <= 3) return "coeur";
  return pick(human.filter(h => h.region === "nilfgaard" && h.id !== "coeur"), rng).id;
}

/** Demandes de magie, nombre compris. Une extension peut le faire dépendre des rangs ou des choix déjà faits. */
export function magicReqs(state, candidates = () => []) {
  const reqs = PROFESSIONS[state.profession]?.magic ?? [];
  const nameOf = uuid => { for (const r of reqs) { const e = candidates(r).find(x => x.uuid === uuid); if (e) return e.name; } return null; };
  return reqs.map(r => ({ ...r, n: typeof r.n === "function" ? r.n(state, nameOf) : r.n }));
}

/* ── Méthodes ────────────────────────────────────────────────────────── */
export function statMethod(state) {
  const m = STAT_METHODS.find(x => x.id === state.statMethod);
  if (!m) return null;
  return { ...m, points: m.points === "custom" ? Number(state.statCustom) || 0 : m.points };
}
export function skillMethod(state) {
  const m = SKILL_METHODS.find(x => x.id === state.skillMethod);
  if (!m) return null;
  return { ...m, prof: m.prof === "custom" ? Number(state.profCustom) || 0 : m.prof, pickup: m.pickup === "custom" ? Number(state.pickupCustom) || 0 : m.pickup };
}
export const methodStats = state => statMethod(state)?.noLuck ? STATS.filter(s => s !== "luck") : STATS;

/** Neuf d10, 1 et 2 relancés. */
export const rollStats = (rng = Math.random) => STATS.map(() => { let v; do v = d(10, rng); while (v < 3); return v; });

/* ── Modificateurs de race et de parcours ────────────────────────────── */
export function statMods(state) {
  const mods = Object.fromEntries(STATS.map(s => [s, RACES[state.race]?.mods?.[s] ?? 0]));
  for (const e of state.life?.on ? state.life.effects ?? [] : []) if (e.stat) mods[e.stat] += e.value;
  return mods;
}
export function finalStat(state, stat, mods = statMods(state)) {
  const v = (Number(state.stats?.[stat]) || 0) + mods[stat];
  return stat === "emp" ? Math.max(1, v) : Math.max(0, v);
}
export const statTotal = state => methodStats(state).reduce((s, k) => s + (Number(state.stats?.[k]) || 0), 0);

/* ── Compétences ─────────────────────────────────────────────────────── */
export const skillCost = (key, doubled = true) => key !== DEF && doubled && SKILLS[key]?.[1] === 2 ? 2 : 1;
export const spent = (ranks, doubled = true) => Object.entries(ranks ?? {}).reduce((s, [k, r]) => s + r * skillCost(k, doubled), 0);

export function packageSkills(state) {
  const prof = PROFESSIONS[state.profession];
  if (!prof) return [];
  return [...prof.skills, ...prof.choices.flatMap((_, i) => state.choices?.[i] ?? [])];
}
export const homeLanguage = state => HOMELANDS.find(h => h.id === state.homeland)?.lang ?? null;

export function pickupPoints(state) {
  const m = skillMethod(state);
  if (!m) return 0;
  if (m.pickup !== "intref") return m.pickup;
  const mods = statMods(state);
  return finalStat(state, "int", mods) + finalStat(state, "ref", mods);
}

/* ── Répartition automatique ─────────────────────────────────────────── */
/* Chaque point va là où le rapport poids / valeur est le plus fort : les
 * caractéristiques clés montent d'abord, sans vider totalement les autres. */
export function statWeights(state, rng = null) {
  const prof = PROFESSIONS[state.profession], race = RACES[state.race];
  const w = {};
  for (const s of STATS) {
    let v = (prof?.stats?.[s] ?? 5) + (race?.lean?.[s] ?? 0);
    if (rng) v *= .88 + rng() * .24;                        // un peu de variété d'un personnage à l'autre
    w[s] = Math.max(.2, v);
  }
  /* Une compétence d'arme à distance choisie donne de l'importance à la DEX. */
  const ranged = (state.choices ?? []).flat().filter(k => k === "archery" || k === "crossbow").length;
  if (ranged) w.dex += ranged;
  return w;
}
/** Les deux caractéristiques qui font le métier. */
export function keyStats(profId) {
  return Object.entries(PROFESSIONS[profId]?.stats ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]);
}

export function autoStats(state, rng = Math.random) {
  const m = statMethod(state), list = methodStats(state), w = statWeights(state, rng);
  const out = Object.fromEntries(STATS.map(s => [s, 0]));
  const keys = keyStats(state.profession).filter(s => list.includes(s));
  if (m.id === "roll") {
    /* Les deux meilleurs dés vont toujours aux deux caractéristiques clés. */
    const dice = [...state.rolled].sort((a, b) => b - a);
    const rest = list.filter(s => !keys.includes(s)).sort((a, b) => w[b] - w[a]);
    [...keys, ...rest].forEach((s, i) => { out[s] = dice[i]; });
    return out;
  }
  const n = list.length, total = Math.max(n, Math.min(m.points, n * STAT_CAP));
  const base = total >= n * 5 ? 3 : total >= n * 3 ? 2 : 1;
  for (const s of list) out[s] = base;
  let left = total - base * n;
  const soft = total >= 80 ? 10 : total >= 60 ? 9 : 8;      // garde de quoi vivre ailleurs
  while (left > 0) {
    const cap = list.some(s => out[s] < soft) ? soft : STAT_CAP;
    const best = list.filter(s => out[s] < cap).sort((a, b) => w[b] / (out[b] - base + 1.6) - w[a] / (out[a] - base + 1.6))[0];
    out[best]++; left--;
  }
  /* Aucune caractéristique ne dépasse les deux clés du métier. */
  for (const key of keys) {
    const top = list.filter(s => !keys.includes(s)).sort((a, b) => out[b] - out[a])[0];
    if (out[top] > out[key]) [out[top], out[key]] = [out[key], out[top]];
  }
  return out;
}

function distribute(ranks, weights, budget, doubled, cap = SKILL_CAP) {
  let left = budget;
  for (;;) {
    const open = Object.keys(weights).filter(k => (ranks[k] ?? 0) < cap && skillCost(k, doubled) <= left);
    if (!open.length) return left;
    const best = open.sort((a, b) => weights[b] / ((ranks[b] ?? 0) + 1) - weights[a] / ((ranks[a] ?? 0) + 1))[0];
    ranks[best] = (ranks[best] ?? 0) + 1;
    left -= skillCost(best, doubled);
  }
}

/** Points de profession : 1 rang minimum partout, puis selon les priorités du métier. */
export function autoProfession(state, { doubled = true, rng = Math.random } = {}) {
  const prof = PROFESSIONS[state.profession], keys = [DEF, ...packageSkills(state)], weights = {}, ranks = {};
  const chosen = (state.choices ?? []).flat();
  const main = prof.focusCombat ? pick(chosen, rng) : null; // une arme de prédilection
  for (const k of keys) {
    let v = prof.sw[k] ?? 5;
    if (LANGUAGES.includes(k)) v = 3;
    else if (k === main) v = 11;
    else if (prof.focusCombat && chosen.includes(k)) v = 5;
    weights[k] = v * (.85 + rng() * .3);
    ranks[k] = 0;
  }
  let left = skillMethod(state).prof;
  for (const k of [...keys].sort((a, b) => skillCost(a, doubled) - skillCost(b, doubled))) {
    if (skillCost(k, doubled) <= left) { ranks[k] = 1; left -= skillCost(k, doubled); }
  }
  distribute(ranks, weights, left, doubled);
  return ranks;
}

/** Compétences acquises : jamais une compétence de profession (p. 49). */
export function autoPickup(state, { doubled = true, rng = Math.random, available = null } = {}) {
  const prof = PROFESSIONS[state.profession], taken = new Set(packageSkills(state)), home = homeLanguage(state);
  const budget = pickupPoints(state), weights = {}, ranks = {};
  if (budget <= 0) return ranks;
  const pool = Object.entries(prof.pickup).filter(([k]) => !taken.has(k) && k !== home && (!available || available.has(k)));
  const mods = statMods(state);
  const scored = pool.map(([k, w]) => [k, w * (.5 + finalStat(state, SKILLS[k][0], mods) / 10)]);
  const count = Math.min(scored.length, Math.max(2, Math.round(budget / 3.4)));
  const chosen = scored.filter(([k]) => k === "dodge");     // savoir éviter un coup passe avant tout
  const rest = scored.filter(([k]) => k !== "dodge");
  while (chosen.length < count && rest.length) {
    const key = weightedPick(rest, rng), i = rest.findIndex(e => e[0] === key);
    chosen.push(rest.splice(i, 1)[0]);
  }
  for (const [k, w] of chosen) { weights[k] = w * (.85 + rng() * .3); ranks[k] = 0; }
  let left = distribute(ranks, weights, budget, doubled);
  /* Très gros budgets : on ouvre d'autres compétences plutôt que de perdre des points. */
  while (left > 0 && rest.length) {
    const [k, w] = rest.shift(); weights[k] = w;
    left = distribute(ranks, { [k]: w }, left, doubled);
  }
  if (left > 0) {
    const others = Object.keys(SKILLS).filter(k => !taken.has(k) && !(k in ranks) && !LANGUAGES.includes(k) && (!available || available.has(k)));
    left = distribute(ranks, Object.fromEntries(others.map(k => [k, 1 + rng()])), left, doubled);
  }
  return Object.fromEntries(Object.entries(ranks).filter(([, r]) => r > 0));
}

/** Choix imposés par le livre (langues, armes), cohérents entre eux. */
export function autoChoices(state, rng = Math.random) {
  const prof = PROFESSIONS[state.profession], home = homeLanguage(state), elf = state.race === "elfe", dwarf = state.race === "nain";
  return prof.choices.map(c => {
    const out = [], rest = c.options.filter(k => k !== home).map(k => {
      let w = 1;
      if (k === "swordsmanship") w = 2.2;
      if (k === "archery") w = elf ? 5 : 1;
      if (k === "melee") w = dwarf ? 3 : 1.2;
      if (k === "commonspeech") w = 3;
      if (k === "eldersp") w = 2;
      return [k, w];
    });
    while (out.length < c.choose && rest.length) {
      const key = weightedPick(rest, rng);
      out.push(key); rest.splice(rest.findIndex(e => e[0] === key), 1);
    }
    return out;
  });
}

/* ── Contrôles ───────────────────────────────────────────────────────── */
export function checkStats(state) {
  const m = statMethod(state), issues = [];
  if (!m) return ["Choisis une méthode de caractéristiques."];
  if (m.id === "roll") {
    if (!state.rolled) return ["Lance les dés."];
    const a = methodStats(state).map(s => state.stats?.[s] ?? 0).sort((x, y) => x - y).join(), b = [...state.rolled].sort((x, y) => x - y).join();
    if (a !== b) issues.push("Chaque dé doit être placé une seule fois.");
    return issues;
  }
  for (const s of methodStats(state)) if (!(state.stats?.[s] >= 1 && state.stats[s] <= STAT_CAP)) issues.push("Chaque caractéristique va de 1 à 10.");
  const left = m.points - statTotal(state);
  if (left > 0) issues.push(`Il reste ${left} point${left > 1 ? "s" : ""} de caractéristique.`);
  if (left < 0) issues.push(`${-left} point${left < -1 ? "s" : ""} de caractéristique en trop.`);
  return [...new Set(issues)];
}
export function checkSkills(state, doubled = true) {
  const m = skillMethod(state), issues = [], keys = [DEF, ...packageSkills(state)];
  if (!m) return ["Choisis une méthode de compétences."];
  const pts = n => `${n} point${n > 1 ? "s" : ""}`;
  if (keys.some(k => !(state.ranks?.[k] >= 1))) issues.push("Chaque compétence de profession demande au moins 1 rang.");
  if ([...Object.values(state.ranks ?? {}), ...Object.values(state.pickup ?? {})].some(r => r > SKILL_CAP)) issues.push(`Aucune compétence ne dépasse ${SKILL_CAP} à la création.`);
  if (Object.keys(state.pickup ?? {}).some(k => keys.includes(k))) issues.push("Une compétence de profession ne peut pas recevoir de points acquis.");
  const lp = m.prof - spent(state.ranks, doubled), la = pickupPoints(state) - spent(state.pickup, doubled);
  if (lp > 0) issues.push(`Il reste ${pts(lp)} de profession.`);
  if (lp < 0) issues.push(`${pts(-lp)} de profession en trop.`);
  if (la > 0) issues.push(`Il reste ${pts(la)} de compétences acquises.`);
  if (la < 0) issues.push(`${pts(-la)} de compétences acquises en trop.`);
  return issues;
}
export function checkChoices(state) {
  const prof = PROFESSIONS[state.profession];
  if (!prof) return ["Choisis une profession."];
  return prof.choices.flatMap((c, i) => (state.choices?.[i]?.length ?? 0) === c.choose ? [] : [`${c.label} : choisis-en ${c.choose}.`]);
}

/** Caractéristiques dérivées (p. 47-48), arrondies à l'inférieur. */
export function derived(state) {
  const f = k => finalStat(state, k), bw = Math.floor((f("body") + f("will")) / 2), prof = PROFESSIONS[state.profession];
  const extra = prof?.derived?.(state) ?? {}, life = state.life?.on ? state.life.effects ?? [] : [], sum = t => life.filter(e => e.target === t).reduce((s, e) => s + e.value, 0);
  return {
    "PS": bw * 5 + sum("hp") + (extra.hp ?? 0), "END": bw * 5 + sum("sta") + (extra.sta ?? 0), "RÉC": bw, "ÉTOU": Math.max(1, Math.min(10, bw)), "Vigueur": Math.max(0, (prof?.vigor ?? 0) + sum("vigor")),
    "ENC": f("body") * 10 + (state.race === "nain" ? 25 : 0), "COU": f("spd") * 3, "SAUT": Math.floor(f("spd") * 3 / 5)
  };
}
