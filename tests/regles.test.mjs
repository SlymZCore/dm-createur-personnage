/* node --test tests/regles.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STATS, RACES, PROFESSIONS, STAT_METHODS, SKILL_METHODS, SKILLS, HOMELANDS, COMBAT_SKILLS } from "../scripts/data.mjs";
import * as R from "../scripts/rules.mjs";
import * as G from "../scripts/generator.mjs";
import * as L from "../scripts/lifepath.mjs";

const bundled = JSON.parse(readFileSync(new URL("../data/items.json", import.meta.url), "utf8"));
const methods = STAT_METHODS.map(m => m.id), RUNS = 60;
const make = async (preset = {}, opts = {}) => { const s = Object.assign(G.newState(), { statMethod: "p70", skillMethod: "book" }, preset); await G.complete(s, opts); return s; };

test("chaque fiche aléatoire respecte toutes les règles", async () => {
  for (const [pid, prof] of Object.entries(PROFESSIONS)) for (const statMethod of methods) for (const doubled of [true, false]) for (let i = 0; i < RUNS / 6; i++) {
    const s = await make({ statMethod, skillMethod: statMethod === "npc" ? "npc" : "book" }, { doubled });
    const t = Object.assign(G.newState(), { statMethod, skillMethod: "book" }); G.setProfession(t, pid); await G.complete(t, { doubled });
    for (const x of [s, t]) {
      const issues = [...R.checkStats(x), ...R.checkSkills(x, doubled), ...R.checkChoices(x)];
      assert.deepEqual(issues, [], `${x.race}/${x.profession}/${statMethod}: ${issues} ${JSON.stringify(x.stats)} ${JSON.stringify(x.ranks)} ${JSON.stringify(x.pickup)}`);
      assert.ok(R.compatible(x.race, x.profession));
      assert.ok(R.allowedHomelands(x.race).some(h => h.id === x.homeland));
      assert.equal(x.gear.length, PROFESSIONS[x.profession].pick);
    }
    assert.equal(t.profession, pid); assert.equal(prof.skills.length + prof.choices.reduce((n, c) => n + c.choose, 0), pid === "marchand" ? 11 : 10);
  }
});

test("les caractéristiques suivent le métier : pas de magicienne à 3 en Volonté", async () => {
  for (const pid of Object.keys(PROFESSIONS)) for (const statMethod of methods.filter(m => m !== "custom")) for (let i = 0; i < RUNS; i++) {
    const s = Object.assign(G.newState(), { statMethod, skillMethod: "book" }); G.setProfession(s, pid); await G.complete(s);
    const keys = R.keyStats(pid), others = R.methodStats(s).filter(k => !keys.includes(k));
    const low = Math.min(...keys.map(k => s.stats[k])), high = Math.max(...others.map(k => s.stats[k]));
    assert.ok(low >= high, `${pid} ${statMethod} ${JSON.stringify(s.stats)}`);
    if (["p60", "p70", "p75", "p80"].includes(statMethod)) assert.ok(low >= 8, `${pid} ${statMethod} ${JSON.stringify(s.stats)}`);
  }
  for (let i = 0; i < RUNS; i++) { const s = Object.assign(G.newState(), { statMethod: "p60", skillMethod: "book" }); G.setProfession(s, "mage"); await G.complete(s); assert.ok(s.stats.will >= 8 && s.ranks.spellcast >= 5); }
});

test("le tirage relance les 1 et les 2 et place les neuf dés", async () => {
  for (let i = 0; i < 400; i++) { const r = R.rollStats(); assert.equal(r.length, 9); assert.ok(r.every(v => v >= 3 && v <= 10)); }
  const s = await make({ statMethod: "roll" });
  assert.deepEqual(STATS.map(k => s.stats[k]).sort(), [...s.rolled].sort());
  const die = s.stats.luck; G.placeDie(s, "will", die);
  assert.equal(s.stats.will, die); assert.deepEqual(R.checkStats(s), []);
});

test("races et professions incompatibles", () => {
  assert.ok(!R.compatible("nain", "mage")); assert.ok(!R.compatible("halfelin", "pretre")); assert.ok(!R.compatible("humain", "sorceleur")); assert.ok(!R.compatible("sorceleur", "barde"));
  assert.ok(R.compatible("elfe", "mage")); assert.ok(R.compatible("sorceleur", "sorceleur"));
  const s = G.newState(); G.setRace(s, "sorceleur"); assert.equal(s.profession, "sorceleur"); G.setRace(s, "nain"); assert.equal(s.profession, null);
  const t = G.newState(); G.setRace(t, "nain"); G.setProfession(t, "sorceleur"); assert.equal(t.race, "sorceleur");
});

test("points de compétences acquises = INT + RÉF finales, difficiles à 2 points", () => {
  const s = Object.assign(G.newState(), { race: "sorceleur", profession: "sorceleur", skillMethod: "book", statMethod: "p70", stats: { int: 6, ref: 8, dex: 5, body: 5, spd: 5, emp: 3, cra: 5, will: 5, luck: 5 } });
  assert.equal(R.pickupPoints(s), 15); assert.equal(R.finalStat(s, "emp"), 1);
  assert.equal(R.spent({ spellcast: 3, awareness: 2 }), 8); assert.equal(R.spent({ spellcast: 3, awareness: 2 }, false), 5);
});

test("compléter conserve ce que le joueur a choisi", async () => {
  for (let i = 0; i < RUNS; i++) {
    const s = Object.assign(G.newState(), { statMethod: "p70", skillMethod: "book" });
    G.setRace(s, "elfe"); G.setProfession(s, "hommedarmes"); s.name = "Test"; s.choices = [["archery"]]; G.initStats(s); s.stats.dex = 9; s.stats.luck = 6; s.pickup = { sailing: 3 }; s.ranks = { archery: 5 }; s.gear = [2];
    await G.complete(s);
    assert.equal(s.race, "elfe"); assert.equal(s.profession, "hommedarmes"); assert.equal(s.name, "Test"); assert.ok(s.choices[0].includes("archery"));
    assert.ok(s.stats.dex >= 9 && s.stats.luck >= 6); assert.ok(s.pickup.sailing >= 3 && s.ranks.archery >= 5); assert.ok(s.gear.includes(2));
    assert.deepEqual([...R.checkStats(s), ...R.checkSkills(s)], []);
  }
});

test("parcours : tables complètes, décennies, sorceleurs à part", async () => {
  for (const race of Object.keys(RACES)) for (const h of R.allowedHomelands(race)) {
    const s = { race, profession: "barde", homeland: h.id, age: 50, life: { on: true } };
    for (const t of L.lifeTables(s)) { const total = t.options.reduce((n, o) => n + o.w, 0); assert.ok([4, 10, 20].includes(total), `${race} ${t.key} ${total}`); }
  }
  const s = await make({ age: 37 }); if (!RACES[s.race].witcher) assert.equal(s.life.events.length, 3);
  const w = Object.assign(G.newState(), { statMethod: "p70", skillMethod: "book" }); G.setRace(w, "sorceleur"); w.age = 120; await G.complete(w);
  assert.equal(w.life.events.length, 10); assert.ok(w.life.events.every(e => e.danger));
  for (const c of [...L.EVENT_CHOICES, ...L.WITCHER_CHOICES, ...L.DANGER_CHOICES]) for (let i = 0; i < 20; i++) { const e = L.makeEvent(w, c.code); assert.ok(e.title && !/undefined|NaN/.test(JSON.stringify(e)), c.code); }
});

test("les objets embarqués correspondent aux données", () => {
  for (const [store, type] of [[RACES, "race"], [PROFESSIONS, "profession"]]) for (const x of Object.values(store)) {
    const item = bundled.find(i => i.type === type && i.name === x.name); assert.ok(item, x.name);
    if (type !== "profession") {
      const got = {}; for (const e of item.effects) if (!e.disabled) for (const a of e.flags["witcher-ttrpg-death-march"].actions) got[a.target] = Number(a.value);
      for (const [k, v] of Object.entries(x.skills)) if (v) assert.equal(got[`system.skills.${SKILLS[k][0]}.${k}.modifier`], v, `${x.name} ${k}`);
      for (const [k, v] of Object.entries(x.mods)) assert.equal(got[`system.stats.${k}.modifier`], v, `${x.name} ${k}`);
      continue;
    }
    assert.deepEqual([...item.system.professionSkills].sort(), [...x.skills].sort(), x.name);
    assert.equal(item.system.vigor ?? 0, x.vigor, x.name); assert.equal(item.system.definingSkill.skillName, x.def, x.name); assert.equal(item.system.definingSkill.stat, x.defStat, x.name);
    assert.deepEqual((item.system.skillChoices ?? []).map(c => [c.choose, c.options.length]), x.choices.map(c => [c.choose, c.options.length]), x.name);
  }
  for (const h of HOMELANDS) assert.ok(SKILLS[h.skill] && SKILLS[h.lang]);
  for (const p of Object.values(PROFESSIONS)) for (const k of [...p.skills, ...Object.keys(p.pickup), ...COMBAT_SKILLS]) assert.ok(SKILLS[k], k);
});
