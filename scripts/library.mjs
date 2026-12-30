/* Recherche des races, professions, armes, sorts… déjà présents dans le monde
 * et ses compendiums. Rien n'est modifié : on ne fait que copier. */
import { MODULE_ID, SYSTEM_ID, RACES, PROFESSIONS, SKILLS } from "./data.mjs";
import { loadExtensions } from "./extensions.mjs";

const norm = s => String(s ?? "").toLowerCase().replace(/[’`]/g, "'").trim();
const FIELDS = ["name", "type", "img", "system.spellForm", "system.spellType", "system.school", "system.tier", "system.danger", "system.kind", "system.type", "system.level", "system.availability",
  "system.definingSkill", "system.professionSkills", "system.skillChoices", "system.vigor", "system.class"];
const get = (o, p) => foundry.utils.getProperty(o, p);

export class Library {
  entries = [];
  bundled = [];

  async load() {
    this.bundled = [...await (await fetch(foundry.utils.getRoute(`modules/${MODULE_ID}/data/items.json`))).json(), ...await loadExtensions()];
    this.entries = game.items.map(i => this.#entry(i, i.uuid, i.toObject()));
    for (const pack of game.packs) {
      if (pack.documentName !== "Item" || !pack.visible) continue;
      if (pack.metadata.system && pack.metadata.system !== SYSTEM_ID) continue;
      try {
        for (const i of await pack.getIndex({ fields: FIELDS })) this.entries.push(this.#entry(i, i.uuid, i));
      } catch (error) { console.warn(`${MODULE_ID} | compendium ignoré : ${pack.collection}`, error); }
    }
    this.#registerCustom();
    return this;
  }
  #entry(src, uuid, data) { return { uuid, name: src.name, key: norm(src.name), type: src.type, img: src.img, system: data.system ?? {} }; }

  /** Races et professions propres au monde : proposées, jamais tirées au hasard. */
  #registerCustom() {
    for (const store of [RACES, PROFESSIONS]) for (const k of Object.keys(store)) if (k.startsWith("x:")) delete store[k];
    const defs = new Set([...this.bundled.map(i => norm(i.system?.definingSkill?.skillName)), ...Object.values(PROFESSIONS).map(p => norm(p.def)), ""]), seen = new Set();
    for (const e of this.entries) {
      if (e.type !== "profession") continue;
      const def = e.system.definingSkill, name = norm(def?.skillName);
      const skills = [...(e.system.professionSkills ?? [])].filter(k => SKILLS[k]);
      const choices = (e.system.skillChoices ?? []).map(c => ({ choose: Number(c.choose) || 1, options: [...(c.options ?? [])].filter(k => SKILLS[k]), label: "Compétences au choix" })).filter(c => c.options.length >= c.choose);
      if (defs.has(name) || seen.has(e.key) || skills.length + choices.reduce((s, c) => s + c.choose, 0) < 5) continue;
      seen.add(e.key);
      const stats = Object.fromEntries(["int", "ref", "dex", "body", "spd", "emp", "cra", "will", "luck"].map(s => [s, 3]));
      for (const k of skills) stats[SKILLS[k][0]] += 1;
      if (def.stat in stats) stats[def.stat] += 2;
      PROFESSIONS[`x:${e.uuid}`] = { name: e.name, source: "Ce monde", custom: true, uuid: e.uuid, img: e.img, vigor: Number(e.system.vigor) || 0, def: def.skillName, defStat: def.stat,
        skills, choices, stats, sw: { def: 7 }, pickup: { dodge: 9, awareness: 6, athletics: 5, resistcoerc: 5, endurance: 4, smallblades: 5, courage: 4 }, coin: 100, coinNote: "valeur par défaut, à fixer par le MJ", pick: 0, gear: [],
        magicUser: skills.includes("spellcast") && Number(e.system.vigor) > 0 };
    }
  }

  async #copy(uuid) {
    const doc = await fromUuid(uuid);
    if (!doc) return null;
    const data = doc.toObject();
    for (const k of ["_id", "folder", "ownership", "sort", "_stats"]) delete data[k];
    return data;
  }

  /** L'objet du monde passe avant celui du compendium, puis avant la copie embarquée. */
  async template(type, def) {
    if (def.uuid) return this.#copy(def.uuid);
    const hit = this.entries.find(e => e.type === type && e.key === norm(def.name) && (type === "race" || (get(e, "system.definingSkill.skillName") && e.system.professionSkills?.length !== 0 && [...(e.system.professionSkills ?? [])].length)));
    const data = hit ? await this.#copy(hit.uuid) : null;
    return data ?? foundry.utils.deepClone(this.bundled.find(i => i.type === type && i.name === def.name));
  }

  find = async names => {
    const keys = names.map(norm), skip = new Set(["race", "profession", "homeland", "perk", "diagrams", "spell", "hex", "ritual"]);
    for (const key of keys) {
      const hit = this.entries.find(e => e.key === key && !skip.has(e.type));
      if (hit) return this.#copy(hit.uuid);
    }
    return null;
  };
  copy = uuid => this.#copy(uuid);

  /** Sorts, rituels, envoûtements ou formules correspondant à une demande de profession. */
  candidates(req) {
    const seen = new Set();
    return this.entries.filter(e => {
      const s = e.system;
      const ok = req.class ? e.type === "spell" && s.class === req.class : req.kind === "spell" ? e.type === "spell" && s.spellForm === req.form && s.spellType === req.tier && (!req.schools || req.schools.includes(s.school))
        : req.kind === "ritual" ? e.type === "ritual" && s.tier === req.tier
        : req.kind === "hex" ? e.type === "hex" && s.danger === req.tier
        : e.type === "diagrams" && s.kind === "formula" && s.type === req.type && s.availability === "witcher";
      if (!ok || seen.has(e.key)) return false;
      seen.add(e.key);
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }
  commonDiagrams() { return this.entries.filter(e => e.type === "diagrams" && e.system.level === "novice" && e.system.availability === "common"); }
  witcherDiagrams() { return this.entries.filter(e => e.type === "diagrams" && e.system.availability === "witcher" && e.system.kind === "formula"); }
}
