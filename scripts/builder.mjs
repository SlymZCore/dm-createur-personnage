/* Construit les données de l'acteur à partir des choix. Sans accès au monde :
 * les objets trouvés sont fournis par `find` (voir library.mjs). */
import { MODULE_ID, SYSTEM_ID, STATS, SKILLS, RACES, PROFESSIONS, HOMELANDS, TERRITORIES, MAGE_SOCIAL, GENDERS } from "./data.mjs";
import { DEF, finalStat, packageSkills, skillMethod, statMethod, derived } from "./rules.mjs";
import { lifeChoice, lifeTables, refreshLife, definingBonus, skillBonus } from "./lifepath.mjs";

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const skillStat = (key, map) => map?.[key]?.statKey ?? SKILLS[key]?.[0];

const action = (target, value) => ({ type: "modify", target, op: "add", value: String(value), when: "always", gate: "always", condition: "", fireCap: "", lasts: "untilEffectEnds" });
const effect = (name, actions, img = "icons/svg/aura.svg") => ({ name, img, type: "base", disabled: false, transfer: true, flags: { [SYSTEM_ID]: { actions } } });

const TARGETS = {
  hp: "system.derivedStats.hp.max", sta: "system.derivedStats.sta.max", vigor: "system.derivedStats.vigor",
  strong: "system.combatMods.strongStrikePenaltyReduction", offhand: "system.combatMods.offhandPenaltyReduction", ev: "system.combatMods.evTolerance"
};
/** Chemin visé par une conséquence du parcours ; null si elle passe ailleurs. */
export function effectTarget(e, map) {
  if (e.stat) return e.stat === "luck" ? "system.stats.luck.max" : `system.stats.${e.stat}.modifier`;
  if (e.skill) return `system.skills.${skillStat(e.skill, map)}.${e.skill}.modifier`;
  return TARGETS[e.target] ?? null;
}

export function socialStanding(state) {
  const race = RACES[state.race], prof = PROFESSIONS[state.profession];
  if (race?.socialText) return race.socialText;
  if (state.profession === "sorciere") return "Tolérée dans les campagnes, haïe et crainte en ville et partout où l’on hait la magie";
  const list = state.profession === "mage" ? MAGE_SOCIAL : race?.social;
  if (!list) return "";
  const base = TERRITORIES.map((t, i) => `${t} : ${list[i].toLowerCase()}`).join(" · ");
  return [base, prof?.name === "Mage" && state.race === "elfe" ? `en tant qu’elfe, ${race.social[0].toLowerCase()} au Nord` : "", ...(state.life?.on ? state.life.social : [])].filter(Boolean).join(" ; ");
}

/** Objet simple quand le monde n'en contient pas l'équivalent. */
const plain = (name, qty = 1, description = "", cost = 0) => ({ name, type: "valuable", img: "icons/svg/item-bag.svg", system: { quantity: qty, description, cost } });

/* Le système compte le poids de tout objet possédé : sans cela, une charrette
 * de 300 kg ferait tomber RÉF, DEX et VIT à 1. */
const NOT_CARRIED = new Set(["Cart", "Mule", "Horse"]);

export async function gearItems(entry, find) {
  const out = [], doc = entry.names.length ? await find(entry.names) : null;
  const cost = Number(/(\d+) couronnes/.exec(entry.label)?.[1]) || 0;
  if (doc) { doc.system.quantity = Math.max(1, entry.qty ?? 1); doc.system.equipped = false; doc.system.isStored = false; if (entry.names.some(n => NOT_CARRIED.has(n))) doc.system.weight = 0; out.push(doc); }
  else out.push(plain(entry.label, entry.qty ?? 1, "", cost));
  for (const extra of entry.extra ?? []) out.push(...await gearItems(extra, find));
  return out;
}

function background(state) {
  if (!state.life?.on) return "";
  const rows = lifeTables(state).map(t => [t.label, lifeChoice(state, t.key)]).filter(([, c]) => c);
  const notes = [];
  if (state.life.contacts.length) notes.push(`<p><strong>Relations et faveurs :</strong> ${esc(state.life.contacts.join(", "))}.</p>`);
  if (state.life.debt) notes.push(`<p><strong>Dettes :</strong> ${state.life.debt} couronnes.</p>`);
  return `<ul>${rows.map(([l, c]) => `<li><strong>${esc(l)} :</strong> ${esc(c.label)}${c.text ? `. ${esc(c.text)}` : ""}</li>`).join("")}</ul>${notes.join("")}`;
}

/**
 * @param {object} state      choix de l'assistant
 * @param {object} deps       { raceItem, professionItem, find, magicItems, diagrams, skillMap }
 */
export async function buildActor(state, { raceItem, professionItem, find, magicItems = [], diagramItems = [], skillMap = null }) {
  refreshLife(state);
  const home = HOMELANDS.find(h => h.id === state.homeland), race = RACES[state.race], prof = PROFESSIONS[state.profession], life = state.life ?? {}, on = !!life.on;
  const system = { stats: {}, skills: {} };
  for (const s of STATS) system.stats[s] = s === "luck" ? { value: finalStat(state, "luck"), max: state.stats.luck || 0 } : { value: Math.max(1, state.stats[s] || 1) };

  const put = (key, rank, category) => { const stat = skillStat(key, skillMap); if (stat) (system.skills[stat] ??= {})[key] = { value: rank, category }; };
  for (const key of packageSkills(state)) put(key, state.ranks[key] ?? 0, "profession");
  for (const [key, rank] of Object.entries(state.pickup ?? {})) if (rank > 0) put(key, rank, "pickup");

  const items = [raceItem];
  professionItem.system.definingSkill.level = (state.ranks[DEF] ?? 0) + definingBonus(state);
  items.push(professionItem);

  if (home) {
    const acts = [];
    /* Le sorceleur suit son propre parcours : l'origine ne lui donne que sa langue (p. 25). */
    if (!race.witcher) acts.push(action(`system.skills.${skillStat(home.skill, skillMap)}.${home.skill}.modifier`, 1));
    const lang = !skillMap || skillMap[home.lang] ? home.lang : "eldersp";
    const effects = acts.length ? [effect(home.name, acts)] : [];
    effects.push(effect(`Langue maternelle : ${SKILLS[lang][2]}`, [action(`system.skills.int.${lang}.modifier`, 8)]));
    items.push({ name: home.name, type: "homeland", img: "icons/svg/village.svg", system: { source: "LdB p. 25",
      description: `<p>${race.witcher ? "" : `+1 en ${SKILLS[home.skill][2]}. `}Langue maternelle : ${SKILLS[lang][2]} (+8).</p>` }, effects });
  }

  const school = on && race.witcher ? lifeChoice(state, "school") : null;
  if (on) {
    const group = list => list.map(e => [effectTarget(e, skillMap), e]).filter(([t]) => t);
    const fromSchool = group(life.effects.filter(e => school && e.label === school.label)), rest = group(life.effects.filter(e => !(school && e.label === school.label)));
    if (school) items.push({ name: school.label, type: "perk", img: `systems/${SYSTEM_ID}/assets/medallions/${school.icon}.png`, system: { description: `<p>${school.text}</p>`, source: "LdB p. 238" }, effects: fromSchool.length ? [effect(school.label, fromSchool.map(([t, e]) => action(t, e.value)))] : [] });
    if (rest.length) items.push({ name: "Parcours de vie", type: "perk", img: "icons/svg/book.svg",
      system: { description: `<ul>${rest.map(([, e]) => `<li>${esc(e.label)} : ${e.value > 0 ? "+" : "−"}${Math.abs(e.value)}${e.skill ? ` en ${SKILLS[e.skill][2]}` : ""}</li>`).join("")}</ul>`, source: "Parcours de vie" },
      effects: rest.map(([t, e]) => effect(e.label, [action(t, e.value)])) });
  }

  for (const entry of prof.fixedGear ?? []) items.push(...await gearItems(entry.names[0] === "Wolf Medallion" && school ? { ...entry, names: [school.medallion] } : entry, find));
  for (const i of state.gear ?? []) if (prof.gear[i]) items.push(...await gearItems(prof.gear[i], find));
  if (on) {
    for (const g of life.gear) items.push(plain(g, 1, "<p>Souvenir du parcours de vie.</p>"));
    for (const entry of life.finds) items.push(...await gearItems(entry, find));
  }
  items.push(...magicItems, ...diagramItems, ...(prof.items?.(state) ?? []));

  const lifeEvents = {};
  for (const ev of on ? life.events : []) {
    const parts = [ev.main, ev.danger].filter(e => e && !["nothing", "none"].includes(e.code));
    if (!parts.length) continue;
    const learned = parts.filter(e => e.learn && e.skill).map(e => ` (${SKILLS[e.skill][2]})`).join("");
    lifeEvents[String(ev.decade)] = { value: `${ev.decade} ans : ${parts.map(e => e.title).join(" / ")}`, details: parts.map(e => e.text).join(" ") + learned };
  }

  Object.assign(system, {
    gender: GENDERS.find(g => g[0] === state.gender)?.[1] ?? state.gender ?? "",
    general: {
      age: Number(state.age) || 0, homeland: home?.name ?? "", socialStanding: socialStanding(state),
      reputation: { value: 0, modifiers: on ? life.rep : [] },
      personality: on ? lifeChoice(state, "personality")?.label ?? "" : "", feelingsOnPeople: on ? lifeChoice(state, "feelings")?.label ?? "" : "",
      details: on ? `<p>${["clothing", "hair", "affectation"].map(k => lifeChoice(state, k)?.label).filter(Boolean).map(esc).join(", ")}.</p>` : "",
      background: background(state), lifeEvents
    },
    currency: { crown: Math.max(0, (Number(state.coin) || 0) + (on ? life.money : 0)) }
  });

  const img = state.img || race.img;
  return {
    name: state.name?.trim() || "Personnage sans nom", type: "character", img, system, items,
    prototypeToken: { name: state.name?.trim() || "Personnage", actorLink: true, disposition: 1, texture: { src: img } },
    flags: { [MODULE_ID]: { method: { stats: statMethod(state)?.label, skills: skillMethod(state)?.label, rolled: state.rolled ?? null } } }
  };
}

export { derived, skillBonus };
