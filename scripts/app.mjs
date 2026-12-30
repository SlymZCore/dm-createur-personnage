import { MODULE_ID, STATS, STAT_LABELS, STAT_LEVELS, STAT_METHODS, SKILL_METHODS, SKILLS, RACES, PROFESSIONS, HOMELANDS, REGION_LABELS, GENDERS, SKILL_CAP, STAT_CAP, TERRITORIES } from "./data.mjs";
import { DEF, allowedHomelands, checkChoices, checkSkills, checkStats, compatible, derived, finalStat, homeLanguage, magicReqs, methodStats, packageSkills, pickupPoints, rollHomeland, rollStats, skillCost, skillMethod, spent, statMethod, statMods, statTotal, autoChoices, autoStats } from "./rules.mjs";
import { completeLife, DANGER_CHOICES, decadeCount, definingBonus, EVENT_CHOICES, lifeTables, makeEvent, refreshLife, rollDecade, rollRow, skillBonus, WITCHER_CHOICES } from "./lifepath.mjs";
import * as G from "./generator.mjs";
import { buildActor } from "./builder.mjs";
import { Library } from "./library.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = s => foundry.utils.escapeHTML ? foundry.utils.escapeHTML(String(s ?? "")) : String(s ?? "").replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const signed = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "";
const level = v => STAT_LEVELS.find(([max]) => v <= max)[1];
const die = (action, label, extra = "") => `<button type="button" class="dmc-die" data-action="${action}" ${extra} data-tooltip="${esc(label)}" aria-label="${esc(label)}"><i class="fa-solid fa-dice-d20" inert></i></button>`;
const REGION_ORDER = ["nord", "nilfgaard", "anciens"];

const STEPS = [
  ["method", "Méthode"], ["race", "Race"], ["profession", "Profession"], ["identity", "Identité"], ["life", "Parcours de vie"],
  ["stats", "Caractéristiques"], ["skills", "Compétences"], ["gear", "Équipement"], ["summary", "Fiche"]
];

export class CharacterCreator extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "dmc-creator", classes: ["dmc-creator"], tag: "section",
    window: { title: "Créer un personnage", icon: "fa-solid fa-user-plus", resizable: true, minimizable: true },
    position: { width: 1000, height: 740 },
    actions: {
      go: CharacterCreator.#go, next: CharacterCreator.#next, back: CharacterCreator.#back,
      statMethod: CharacterCreator.#statMethod, skillMethod: CharacterCreator.#skillMethod,
      complete: CharacterCreator.#complete, regenerate: CharacterCreator.#regenerate, startManual: CharacterCreator.#next,
      race: CharacterCreator.#race, randomRace: CharacterCreator.#randomRace, profession: CharacterCreator.#profession, randomProfession: CharacterCreator.#randomProfession,
      choice: CharacterCreator.#choice, randomChoices: CharacterCreator.#randomChoices,
      gender: CharacterCreator.#gender, randomIdentity: CharacterCreator.#randomIdentity, portrait: CharacterCreator.#portrait,
      lifeOn: CharacterCreator.#lifeOn, lifeOff: CharacterCreator.#lifeOff, lifeRoll: CharacterCreator.#lifeRoll, rowRoll: CharacterCreator.#rowRoll, eventRoll: CharacterCreator.#eventRoll,
      rollDice: CharacterCreator.#rollDice, statPip: CharacterCreator.#statPip, statStep: CharacterCreator.#statStep, autoStats: CharacterCreator.#autoStats, fillStats: CharacterCreator.#fillStats, resetStats: CharacterCreator.#resetStats,
      skillPip: CharacterCreator.#skillPip, autoSkills: CharacterCreator.#autoSkills, fillSkills: CharacterCreator.#fillSkills, resetSkills: CharacterCreator.#resetSkills,
      gear: CharacterCreator.#gear, randomGear: CharacterCreator.#randomGear, magic: CharacterCreator.#magic, randomMagic: CharacterCreator.#randomMagic, rollCoin: CharacterCreator.#rollCoin,
      create: CharacterCreator.#create
    }
  };

  pc = G.newState();   // « state » est déjà pris par ApplicationV2
  step = "method";
  busy = false;
  #library = null;
  #scroll = 0;

  /* ── Réglages et outils ───────────────────────────────────────────── */
  get doubled() { return game.settings.get(MODULE_ID, "difficultDouble"); }
  get opts() {
    return { supplements: game.settings.get(MODULE_ID, "supplements"), doubled: this.doubled, available: this.available,
      io: { stats: () => this.#rollStatDice(), coin: mult => this.#rollCoinDice(mult), candidates: req => this.#library.candidates(req) } };
  }
  /** Compétences réellement présentes dans le système, règles maison éteintes comprises. */
  get available() {
    const map = CONFIG.WITCHER?.skillMap;
    return map ? new Set(Object.keys(map).filter(k => !map[k].homebrew)) : null;
  }
  skillName(key) {
    if (key === DEF) return PROFESSIONS[this.pc.profession]?.def ?? "Compétence exclusive";
    const path = CONFIG.WITCHER?.skillLabel?.(key), label = path ? game.i18n.localize(path) : null;
    return label && label !== path ? label : SKILLS[key]?.[2] ?? key;
  }
  issues() {
    const s = this.pc, out = [];
    const add = (step, list) => list.forEach(text => out.push({ step, text }));
    if (!s.statMethod || !s.skillMethod) add("method", ["Choisis les deux méthodes."]);
    if (!s.race) add("race", ["Choisis une race."]);
    add("profession", checkChoices(s));
    if (s.race && s.profession && !compatible(s.race, s.profession)) add("profession", ["Cette race ne peut pas exercer cette profession."]);
    if (!s.homeland) add("identity", ["Choisis une origine."]);
    if (!s.name.trim()) add("identity", ["Donne un nom au personnage."]);
    if (s.statMethod) add("stats", checkStats(s));
    if (s.skillMethod && s.profession) add("skills", checkSkills(s, this.doubled));
    if (s.profession) magicReqs(s, req => this.#library.candidates(req)).forEach((r, i) => { const extra = (s.magic[i]?.length ?? 0) - r.n; if (extra > 0) add("gear", [`${r.label} : ${extra} en trop.`]); });
    return out;
  }
  #ready(step) {
    const s = this.pc;
    if (step === "method") return true;
    if (!s.statMethod || !s.skillMethod) return false;
    if (["skills", "gear"].includes(step)) return !!s.profession && !checkChoices(s).length;
    if (step === "life") return !!s.race && !!s.homeland && !!s.age;
    return true;
  }
  #done(step) {
    const s = this.pc;
    if (step === "gear") return !!s.profession && s.coin != null && s.gear.length === PROFESSIONS[s.profession].pick;
    if (step === "life") return s.life.on !== null;
    if (step === "summary") return false;
    return this.#ready(step) && !this.issues().some(i => i.step === step);
  }

  /* ── Rendu ────────────────────────────────────────────────────────── */
  async _prepareContext() {
    this.#library ??= await new Library().load();
    return {};
  }
  async _renderHTML() {
    const i = STEPS.findIndex(s => s[0] === this.step), next = STEPS[i + 1];
    const rail = STEPS.map(([id, label]) => `<li><button type="button" data-action="go" data-step="${id}" class="${id === this.step ? "is-current" : ""} ${this.#done(id) ? "is-done" : ""}" ${id === this.step ? 'aria-current="step"' : ""} ${this.#ready(id) ? "" : "disabled"}><span>${label}</span><small>${esc(this.#railValue(id))}</small></button></li>`).join("");
    const canAuto = this.pc.statMethod && this.pc.skillMethod;
    return `<nav class="dmc-rail" aria-label="Étapes"><ol>${rail}</ol></nav>
      <div class="dmc-main" data-step="${this.step}">${this[`_${this.step}`]()}</div>
      <footer class="dmc-foot">
        <button type="button" class="dmc-quiet" data-action="complete" ${canAuto ? "" : "disabled"} data-tooltip="Garde tes choix et tire le reste au hasard"><i class="fa-solid fa-dice" inert></i> Compléter au hasard</button>
        <span class="dmc-foot-gap"></span>
        ${i > 0 ? `<button type="button" class="dmc-quiet" data-action="back">Retour</button>` : ""}
        ${this.step === "summary" ? `<button type="button" class="dmc-primary" data-action="create" ${this.issues().length || this.busy ? "disabled" : ""}><i class="fa-solid fa-feather" inert></i> Créer la fiche</button>`
          : `<button type="button" class="dmc-primary" data-action="next" ${this.#ready(next[0]) ? "" : "disabled"}>${next[1]} <i class="fa-solid fa-arrow-right" inert></i></button>`}
      </footer>`;
  }
  _replaceHTML(result, content) {
    const main = content.querySelector(".dmc-main"), same = main?.dataset.step === this.step, top = same ? main.scrollTop : 0;
    const focus = same ? document.activeElement?.closest?.("[data-key]")?.dataset.key : null;
    content.innerHTML = result;
    content.querySelector(".dmc-main").scrollTop = top;
    if (focus) content.querySelector(`[data-key="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }
  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element.addEventListener("change", event => this.#onChange(event));
  }
  #railValue(id) {
    const s = this.pc;
    switch (id) {
      case "method": return [STAT_METHODS.find(m => m.id === s.statMethod)?.value].filter(Boolean).join();
      case "race": return RACES[s.race]?.label ?? "";
      case "profession": return PROFESSIONS[s.profession]?.name ?? "";
      case "identity": return s.name || (HOMELANDS.find(h => h.id === s.homeland)?.name ?? "");
      case "life": return s.life.on === null ? "facultatif" : s.life.on ? `${s.age} ans` : "passé";
      case "stats": { const m = statMethod(s); if (!m) return ""; return m.id === "roll" ? (s.rolled ? "dés placés" : "") : Object.keys(s.stats).length ? `${statTotal(s)} / ${m.points}` : ""; }
      case "skills": { const m = skillMethod(s); return m && s.profession && Object.keys(s.ranks).length ? `${spent(s.ranks, this.doubled)} / ${m.prof}` : ""; }
      case "gear": return s.coin != null ? `${s.coin} couronnes` : "";
      default: return "";
    }
  }
  #head(title, text, buttons = "") { return `<header class="dmc-head"><div><h2>${title}</h2>${text ? `<p>${text}</p>` : ""}</div><div class="dmc-tools">${buttons}</div></header>`; }

  /* 1. Méthode : redemandée à chaque personnage */
  _method() {
    const s = this.pc, both = s.statMethod && s.skillMethod;
    const card = (m, action, on) => `<button type="button" class="dmc-method ${on ? "is-on" : ""}" data-action="${action}" data-id="${m.id}" aria-pressed="${on}"><strong>${m.value}</strong><span>${m.label}</span><small>${m.hint}</small><em>${m.source}</em></button>`;
    const num = (key, label, value) => `<label class="dmc-num">${label}<input type="number" min="0" max="200" name="${key}" data-key="${key}" value="${value}"></label>`;
    return `${this.#head("Combien de points à répartir ?", "La méthode se choisit à chaque nouveau personnage.")}
      <h3>Caractéristiques</h3><div class="dmc-methods">${STAT_METHODS.map(m => card(m, "statMethod", s.statMethod === m.id)).join("")}</div>
      ${s.statMethod === "custom" ? num("statCustom", "Points de caractéristiques", s.statCustom) : ""}
      <h3>Compétences</h3><div class="dmc-methods dmc-methods-3">${SKILL_METHODS.map(m => card(m, "skillMethod", s.skillMethod === m.id)).join("")}</div>
      ${s.skillMethod === "custom" ? `<div class="dmc-inline">${num("profCustom", "Points de profession", s.profCustom)}${num("pickupCustom", "Points de compétences acquises", s.pickupCustom)}</div>` : ""}
      <div class="dmc-start">
        <button type="button" class="dmc-primary" data-action="regenerate" ${both ? "" : "disabled"}><i class="fa-solid fa-dice" inert></i> Tout tirer au hasard</button>
        <button type="button" data-action="startManual" ${both ? "" : "disabled"}>Choisir étape par étape</button>
        ${both ? "" : `<p>Choisis une méthode dans chaque liste pour continuer.</p>`}
      </div>`;
  }

  /* 2. Race */
  _race() {
    const s = this.pc, sup = this.opts.supplements;
    const cards = Object.entries(RACES).filter(([, r]) => sup || !r.supplement).map(([id, r]) => `<button type="button" class="dmc-card ${s.race === id ? "is-on" : ""}" data-action="race" data-id="${id}" aria-pressed="${s.race === id}">
      <img src="${esc(r.img)}" alt=""><span class="dmc-card-body"><strong>${esc(r.label)}</strong><span>${r.perks.map(p => `<span class="dmc-perk">${esc(p)}</span>`).join("")}</span><em>${esc(r.source)}</em></span></button>`).join("");
    const race = RACES[s.race];
    return `${this.#head("Race", "", die("randomRace", "Tirer une race"))}<div class="dmc-cards">${cards}</div>
      ${race?.social ? `<table class="dmc-table"><caption>Statut social</caption><thead><tr>${TERRITORIES.map(t => `<th>${t}</th>`).join("")}</tr></thead><tbody><tr>${race.social.map(x => `<td>${x}</td>`).join("")}</tr></tbody></table>` : ""}`;
  }

  /* 3. Profession */
  _profession() {
    const s = this.pc, sup = this.opts.supplements, prof = PROFESSIONS[s.profession];
    const card = ([id, p]) => {
      const ok = !s.race || compatible(s.race, id), keys = Object.entries(p.stats).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => STAT_LABELS[k][0]).join(", ");
      return `<button type="button" class="dmc-card dmc-prof ${s.profession === id ? "is-on" : ""}" data-action="profession" data-id="${esc(id)}" aria-pressed="${s.profession === id}" ${ok ? "" : `disabled data-tooltip="${p.witcher ? "Réservé à la race sorceleur" : p.bond ? `Réservé à la race ${esc(p.bondName ?? p.name).toLowerCase()}` : RACES[s.race].witcher || RACES[s.race].bond ? "Cette race va avec sa propre profession" : "Réservé aux humains et aux elfes"}"`}>
        <img src="${esc(p.img)}" alt=""><span class="dmc-card-body"><strong>${esc(p.name)}</strong><span class="dmc-perk">${esc(p.def)}</span><span class="dmc-perk">${keys}${p.vigor ? ` · Vigueur ${p.vigor}` : ""}</span></span></button>`;
    };
    const all = Object.entries(PROFESSIONS), main = all.filter(([, p]) => !p.custom && (sup || !p.supplement)), own = all.filter(([, p]) => p.custom);
    let detail = "";
    if (prof) {
      const picks = prof.choices.map((c, i) => `<fieldset class="dmc-choice"><legend>${esc(c.label)} : ${s.choices[i]?.length ?? 0} sur ${c.choose}</legend>${c.options.map(k => { const on = s.choices[i]?.includes(k); return `<button type="button" class="dmc-chip ${on ? "is-on" : ""}" data-action="choice" data-i="${i}" data-id="${k}" aria-pressed="${!!on}" ${!on && s.choices[i]?.length >= c.choose ? "disabled" : ""}>${esc(this.skillName(k))}${homeLanguage(s) === k ? " (maternelle)" : ""}</button>`; }).join("")}</fieldset>`).join("");
      detail = `<section class="dmc-detail"><h3>${esc(prof.name)}</h3><p><strong>${esc(prof.def)}</strong>, ${prof.skills.map(k => esc(this.skillName(k))).join(", ")}. <em>${esc(prof.source)}</em></p>
        ${picks ? `<div class="dmc-choices">${picks}${die("randomChoices", "Tirer ces choix")}</div>` : ""}</section>`;
    }
    return `${this.#head("Profession", "", die("randomProfession", "Tirer une profession"))}<div class="dmc-cards dmc-cards-prof">${main.map(card).join("")}</div>
      ${own.length ? `<h3>Propres à ce monde</h3><div class="dmc-cards dmc-cards-prof">${own.map(card).join("")}</div>` : ""}${detail}`;
  }

  /* 4. Identité */
  _identity() {
    const s = this.pc, race = RACES[s.race], home = HOMELANDS.find(h => h.id === s.homeland), list = s.race ? allowedHomelands(s.race) : HOMELANDS;
    const groups = REGION_ORDER.map(r => { const o = list.filter(h => h.region === r); return o.length ? `<optgroup label="${REGION_LABELS[r]}">${o.map(h => `<option value="${h.id}" ${h.id === s.homeland ? "selected" : ""}>${h.name}${race?.witcher ? "" : ` (+1 ${esc(this.skillName(h.skill))})`}</option>`).join("")}</optgroup>` : ""; }).join("");
    return `${this.#head("Identité", "")}
      <div class="dmc-identity"><button type="button" class="dmc-portrait" data-action="portrait" data-tooltip="Changer le portrait" aria-label="Changer le portrait"><img src="${esc(s.img || race?.img || "icons/svg/mystery-man.svg")}" alt=""></button>
      <div class="dmc-fields">
        <div class="dmc-field"><span>Genre</span><div class="dmc-seg">${GENDERS.map(([id, l]) => `<button type="button" class="${s.gender === id ? "is-on" : ""}" data-action="gender" data-id="${id}" aria-pressed="${s.gender === id}">${l}</button>`).join("")}</div>${die("randomIdentity", "Tirer le genre", 'data-part="gender"')}</div>
        <div class="dmc-field"><label for="dmc-home">Origine</label><select id="dmc-home" name="homeland" data-key="homeland"><option value="">Choisir…</option>${groups}</select>${die("randomIdentity", "Tirer l’origine", 'data-part="homeland"')}</div>
        <div class="dmc-field"><label for="dmc-age">Âge</label><input id="dmc-age" type="number" name="age" data-key="age" min="16" max="600" value="${s.age ?? ""}" placeholder="${race ? race.age.join(" à ") : ""}">${die("randomIdentity", "Tirer l’âge", 'data-part="age"')}</div>
        <div class="dmc-field"><label for="dmc-name">Nom</label><input id="dmc-name" type="text" name="name" data-key="name" value="${esc(s.name)}" autocomplete="off">${die("randomIdentity", "Tirer un nom", 'data-part="name"')}</div>
        ${home ? `<p class="dmc-note">Langue maternelle : ${esc(this.skillName(this.available?.has(home.lang) === false ? "eldersp" : home.lang))} (+8).${race?.witcher ? " Un sorceleur suit son propre parcours : son origine ne donne pas de bonus de compétence." : ""}${race?.witcher && (s.age < 50 || s.age > 260) && s.age ? " Le livre donne 50 à 260 ans aux sorceleurs." : ""}</p>` : ""}
      </div></div>`;
  }

  /* 5. Parcours de vie */
  _life() {
    const s = this.pc, life = s.life;
    if (!life.on) return `${this.#head("Parcours de vie", "Famille, rencontres, coups du sort : le livre le propose en option. Il peut apporter des bonus comme des ennuis.")}
      <div class="dmc-start"><button type="button" class="dmc-primary" data-action="lifeOn"><i class="fa-solid fa-dice" inert></i> Tirer un parcours</button><button type="button" data-action="lifeOff" class="${life.on === false ? "is-on" : ""}">Passer cette étape</button></div>`;
    const opts = (list, sel) => list.map((o, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${esc(o.label)}</option>`).join("");
    const rows = lifeTables(s).map(t => { const o = t.options[life.sel[t.key]]; return `<div class="dmc-row"><label for="dmc-l-${t.key}">${t.label}</label><select id="dmc-l-${t.key}" data-life="${t.key}" data-key="life-${t.key}">${opts(t.options, life.sel[t.key])}</select>${die("rowRoll", `Relancer : ${t.label}`, `data-id="${t.key}"`)}${o?.text ? `<p>${esc(o.text)}</p>` : ""}</div>`; }).join("");
    const grouped = (list, code) => Object.entries(Object.groupBy(list, x => x.group)).map(([g, l]) => `<optgroup label="${g}">${l.map(x => `<option value="${x.code}" ${x.code === code ? "selected" : ""}>${esc(x.label)}</option>`).join("")}</optgroup>`).join("");
    const w = RACES[s.race].witcher;
    const part = (e, i, slot, list) => `<select data-event="${i}" data-slot="${slot}" data-key="ev-${i}-${slot}" aria-label="${slot === "danger" ? "Danger" : "Événement"}">${grouped(list, e.code)}</select>
      ${e.learn ? `<select data-learn="${i}" data-slot="${slot}" data-key="learn-${i}-${slot}" aria-label="Compétence apprise">${Object.keys(SKILLS).filter(k => e.learn === "int" ? SKILLS[k][0] === "int" : ["brawling", "melee", "smallblades", "staffspear", "swordsmanship", "archery", "crossbow"].includes(k)).map(k => `<option value="${k}" ${k === e.skill ? "selected" : ""}>${esc(this.skillName(k))}</option>`).join("")}</select>` : ""}${e.text ? `<p>${esc(e.text)}</p>` : ""}`;
    const events = life.events.map((e, i) => `<li><strong>${e.decade} ans</strong><div>${part(e.main, i, "main", w ? WITCHER_CHOICES : EVENT_CHOICES)}${w ? part(e.danger, i, "danger", DANGER_CHOICES) : ""}</div>${die("eventRoll", "Relancer cette décennie", `data-i="${i}"`)}</li>`).join("");
    const special = { strong: "aucun malus aux frappes puissantes", offhand: "aucun malus à deux armes" };
    const fx = life.effects.map(e => `${esc(e.label)} : ${special[e.target] ?? (e.target === "ev" ? `pénalité d’armure réduite de ${e.value}` : `${signed(e.value)} ${e.stat ? STAT_LABELS[e.stat][0] : e.skill ? esc(this.skillName(e.skill)) : e.def ? esc(this.skillName(DEF)) : ({ hp: "PS", sta: "END", vigor: "Vigueur" })[e.target]}`)}`);
    if (life.money) fx.push(`+${life.money} couronnes`); if (life.debt) fx.push(`dette de ${life.debt} couronnes`); for (const r of life.rep) fx.push(`${esc(r.name)} : +${r.value} Réputation`);
    return `${this.#head("Parcours de vie", "", `<button type="button" data-action="lifeRoll"><i class="fa-solid fa-dice" inert></i> Relancer tout</button><button type="button" data-action="lifeOff">Passer</button>`)}
      ${fx.length ? `<p class="dmc-note"><strong>Conséquences :</strong> ${fx.join(" ; ")}.</p>` : ""}
      <div class="dmc-life"><section><h3>Origines et caractère</h3>${rows}</section><section><h3>${decadeCount(s)} ${RACES[s.race].lifeEvents ? "événement" : "décennie"}${decadeCount(s) > 1 ? "s" : ""}</h3><ol class="dmc-events">${events || "<li>Trop jeune pour avoir vécu un événement marquant.</li>"}</ol></section></div>`;
  }

  /* 6. Caractéristiques */
  _stats() {
    const s = this.pc, m = statMethod(s), list = methodStats(s), mods = statMods(s), roll = m.id === "roll";
    if (!roll) G.initStats(s);
    if (roll && !s.rolled) return `${this.#head("Caractéristiques", "Neuf d10, en relançant les 1 et les 2. Tu placeras ensuite chaque résultat.")}<div class="dmc-start"><button type="button" class="dmc-primary" data-action="rollDice"><i class="fa-solid fa-dice" inert></i> Lancer les neuf dés</button></div>`;
    const left = roll ? 0 : m.points - statTotal(s), keys = s.profession ? Object.entries(PROFESSIONS[s.profession].stats).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]) : [];
    const rows = list.map(k => {
      const v = s.stats[k] ?? 0, f = finalStat(s, k, mods);
      const control = roll
        ? `<select data-die="${k}" data-key="die-${k}" aria-label="${STAT_LABELS[k][1]}">${[...new Set(s.rolled)].sort((a, b) => b - a).map(x => `<option ${x === v ? "selected" : ""}>${x}</option>`).join("")}</select><span class="dmc-pips is-read">${Array.from({ length: STAT_CAP }, (_, i) => `<i class="${i < v ? "is-on" : ""}"></i>`).join("")}</span>`
        : `<button type="button" class="dmc-step" data-action="statStep" data-id="${k}" data-n="-1" data-key="m-${k}" aria-label="${STAT_LABELS[k][1]} moins 1" ${v <= 1 ? "disabled" : ""}>−</button><span class="dmc-pips">${Array.from({ length: STAT_CAP }, (_, i) => `<button type="button" tabindex="-1" class="${i < v ? "is-on" : ""}" data-action="statPip" data-id="${k}" data-n="${i + 1}" aria-label="${STAT_LABELS[k][1]} à ${i + 1}"></button>`).join("")}</span><button type="button" class="dmc-step" data-action="statStep" data-id="${k}" data-n="1" data-key="p-${k}" aria-label="${STAT_LABELS[k][1]} plus 1" ${v >= STAT_CAP || left <= 0 ? "disabled" : ""}>+</button>`;
      return `<div class="dmc-stat ${keys.includes(k) ? "is-key" : ""}"><span class="dmc-abbr">${STAT_LABELS[k][0]}</span><span class="dmc-full">${STAT_LABELS[k][1]}${keys.includes(k) ? "<small>clé du métier</small>" : ""}</span>${control}<strong class="dmc-val">${f}</strong><span class="dmc-mod">${mods[k] || (k === "emp" && f !== v) ? `${v} ${signed(mods[k])}` : ""}</span><em>${level(f)}</em></div>`;
    }).join("");
    const der = Object.entries(derived(s)).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    const auto = s.profession && s.race;
    return `${this.#head("Caractéristiques", "", `${roll ? `<button type="button" data-action="rollDice"><i class="fa-solid fa-dice" inert></i> Relancer les dés</button>` : `<button type="button" data-action="resetStats">Remettre à zéro</button>${left > 0 && auto ? `<button type="button" data-action="fillStats">Placer le reste</button>` : ""}`}<button type="button" data-action="autoStats" ${auto ? "" : 'disabled data-tooltip="Choisis d’abord une race et une profession"'}><i class="fa-solid fa-wand-magic-sparkles" inert></i> Répartir selon le métier</button>`)}
      ${roll ? `<p class="dmc-budget">Dés : <strong>${[...s.rolled].sort((a, b) => b - a).join(" · ")}</strong><span>Choisir une valeur l’échange avec la caractéristique qui la portait.</span></p>` : `<p class="dmc-budget ${left < 0 ? "is-over" : ""}">Points restants : <strong>${left}</strong> sur ${m.points}</p>`}
      <div class="dmc-stats">${rows}</div><dl class="dmc-derived">${der}</dl>`;
  }

  /* 7. Compétences */
  _skills() {
    const s = this.pc, m = skillMethod(s), doubled = this.doubled, mods = statMods(s), prof = PROFESSIONS[s.profession];
    const pack = packageSkills(s), leftP = m.prof - spent(s.ranks, doubled), budget = pickupPoints(s), leftA = budget - spent(s.pickup, doubled);
    const home = homeLanguage(s), hb = RACES[s.race]?.witcher ? null : HOMELANDS.find(h => h.id === s.homeland)?.skill;
    const row = (k, pool) => {
      const ranks = pool === "prof" ? s.ranks : s.pickup, r = ranks[k] ?? 0, stat = k === DEF ? prof.defStat : SKILLS[k][0], left = pool === "prof" ? leftP : leftA, cost = skillCost(k, doubled);
      const bonus = k === DEF ? definingBonus(s) : (RACES[s.race]?.skills?.[k] ?? 0) + (hb === k ? 1 : 0) + (home === k ? 8 : 0) + skillBonus(s, k);
      const base = stat ? finalStat(s, stat, mods) + r + bonus : null;
      return `<div class="dmc-skill ${r ? "" : "is-zero"}"><span class="dmc-sname">${esc(this.skillName(k))}${cost === 2 ? '<abbr data-tooltip="Compétence difficile : 2 points par rang">×2</abbr>' : ""}</span><span class="dmc-sstat">${stat ? STAT_LABELS[stat][0] : ""}</span>
        <span class="dmc-pips" role="group" aria-label="${esc(this.skillName(k))}">${Array.from({ length: SKILL_CAP }, (_, i) => `<button type="button" class="${i < r ? "is-on" : ""}" data-action="skillPip" data-pool="${pool}" data-id="${k}" data-n="${i + 1}" data-key="${pool}-${k}-${i}" aria-label="Rang ${i + 1}" ${i + 1 > r && (i + 1 - r) * cost > left ? "disabled" : ""}></button>`).join("")}</span>
        <span class="dmc-mod">${bonus ? signed(bonus) : ""}</span><strong class="dmc-val" data-tooltip="Base : caractéristique + rang + bonus">${base ?? "–"}</strong></div>`;
    };
    const byStat = STATS.filter(x => x !== "spd" && x !== "luck").map(st => {
      const keys = Object.keys(SKILLS).filter(k => SKILLS[k][0] === st && !pack.includes(k) && (!this.available || this.available.has(k)));
      return keys.length ? `<section><h4>${STAT_LABELS[st][1]}</h4>${keys.map(k => row(k, "pickup")).join("")}</section>` : "";
    }).join("");
    return `${this.#head("Compétences", `6 au maximum à la création, avant les bonus. Au moins 1 rang dans chaque compétence de profession.${doubled ? " Les compétences ×2 coûtent 2 points par rang." : ""}`, `<button type="button" data-action="resetSkills">Remettre à zéro</button>${leftP > 0 || leftA > 0 ? `<button type="button" data-action="fillSkills">Placer le reste</button>` : ""}<button type="button" data-action="autoSkills"><i class="fa-solid fa-wand-magic-sparkles" inert></i> Répartir selon le métier</button>`)}
      <div class="dmc-skillcols"><section><h3>${esc(prof.name)}</h3><p class="dmc-budget ${leftP < 0 ? "is-over" : ""}">Points restants : <strong>${leftP}</strong> sur ${m.prof}</p>${[DEF, ...pack].map(k => row(k, "prof")).join("")}</section>
      <section><h3>Compétences acquises</h3><p class="dmc-budget ${leftA < 0 ? "is-over" : ""}">Points restants : <strong>${leftA}</strong> sur ${budget}${m.pickup === "intref" ? ` <span>INT ${finalStat(s, "int", mods)} + RÉF ${finalStat(s, "ref", mods)}</span>` : ""}</p>${budget > 0 ? `<div class="dmc-pickups">${byStat}</div>` : "<p>Cette méthode n’en donne aucune.</p>"}</section></div>`;
  }

  /* 8. Équipement, argent et magie */
  _gear() {
    const s = this.pc, prof = PROFESSIONS[s.profession], full = s.gear.length >= prof.pick;
    const gear = prof.gear.map((g, i) => { const on = s.gear.includes(i); return `<button type="button" class="dmc-chip ${on ? "is-on" : ""}" data-action="gear" data-i="${i}" data-key="gear-${i}" aria-pressed="${on}" ${!on && full ? "disabled" : ""}>${esc(g.label)}${g.qty > 1 ? ` ×${g.qty}` : ""}</button>`; }).join("");
    const magic = magicReqs(s, req => this.#library.candidates(req)).map((req, i) => {
      if (!req.n && !s.magic[i]?.length) return "";
      const pool = this.#library.candidates(req), have = s.magic[i] ?? [], n = Math.min(req.n, pool.length);
      return `<section class="dmc-magic"><h3>${esc(req.label)} : ${have.length} sur ${req.n}${pool.length > n ? die("randomMagic", `Tirer : ${req.label}`, `data-i="${i}"`) : ""}</h3>${pool.length ? `<div class="dmc-chips">${pool.map(e => { const on = have.includes(e.uuid); return `<button type="button" class="dmc-chip ${on ? "is-on" : ""}" data-action="magic" data-i="${i}" data-id="${esc(e.uuid)}" data-key="mg-${esc(e.uuid)}" aria-pressed="${on}" ${!on && have.length >= req.n ? "disabled" : ""}>${esc(e.name)}</button>`; }).join("")}</div>` : `<p class="dmc-note">Aucun objet de ce type dans ce monde ni ses compendiums : à ajouter à la main sur la fiche.</p>`}</section>`;
    }).join("");
    return `${this.#head("Équipement", "")}
      <section><h3>Argent de départ</h3><div class="dmc-coin"><label for="dmc-coin">Couronnes</label><input id="dmc-coin" type="number" min="0" name="coin" data-key="coin" value="${s.coin ?? ""}"><button type="button" data-action="rollCoin"><i class="fa-solid fa-dice" inert></i> 2d6 × ${prof.coin}</button>${prof.coinNote ? `<span>${esc(prof.coinNote)}</span>` : ""}</div></section>
      ${prof.fixedGear ? `<p class="dmc-note">D’office : ${prof.fixedGear.map(g => esc(g.label)).join(", ")}.</p>` : ""}
      ${prof.gear.length ? `<section><h3>Objets de métier : ${s.gear.length} sur ${prof.pick}${die("randomGear", "Tirer les objets")}</h3><div class="dmc-chips">${gear}</div></section>` : ""}${magic}`;
  }

  /* 9. Fiche */
  _summary() {
    const s = this.pc, issues = this.issues(), race = RACES[s.race], prof = PROFESSIONS[s.profession], mods = statMods(s);
    const list = ranks => Object.entries(ranks).filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]).map(([k, r]) => `<li>${esc(this.skillName(k))} <strong>${r}</strong></li>`).join("");
    const names = (prof?.magic ?? []).flatMap((req, i) => { const pool = this.#library.candidates(req); return (s.magic[i] ?? []).map(id => pool.find(e => e.uuid === id)?.name).filter(Boolean); });
    const assign = !game.user.isGM && !game.user.character;
    return `<div class="dmc-sheet"><img src="${esc(s.img || race?.img || "icons/svg/mystery-man.svg")}" alt=""><div><h2>${esc(s.name || "Sans nom")}</h2><p>${[race?.label, prof?.name, HOMELANDS.find(h => h.id === s.homeland)?.name, s.age ? `${s.age} ans` : ""].filter(Boolean).map(esc).join(", ")}</p>
      <button type="button" data-action="regenerate"><i class="fa-solid fa-dice" inert></i> Tirer un autre personnage</button></div></div>
      ${issues.length ? `<ul class="dmc-issues">${issues.map(i => `<li><button type="button" data-action="go" data-step="${i.step}">${esc(i.text)}</button></li>`).join("")}</ul>` : ""}
      ${Object.keys(s.stats).length ? `<div class="dmc-sumstats">${methodStats(s).map(k => `<div><span>${STAT_LABELS[k][0]}</span><strong>${finalStat(s, k, mods)}</strong></div>`).join("")}</div><dl class="dmc-derived">${Object.entries(derived(s)).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}
      <div class="dmc-sumcols"><section><h3>Profession</h3><ul>${list(s.ranks)}</ul></section><section><h3>Acquises</h3><ul>${list(s.pickup) || "<li>Aucune</li>"}</ul></section>
      <section><h3>Possessions</h3><ul>${s.coin != null ? `<li>${s.coin + (s.life.on ? s.life.money : 0)} couronnes</li>` : ""}${prof ? [...(prof.fixedGear ?? []), ...s.gear.map(i => prof.gear[i])].map(g => `<li>${esc(g.label)}</li>`).join("") : ""}</ul>${names.length ? `<h3>Magie et formules</h3><ul>${names.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}</section></div>
      ${assign ? `<label class="dmc-assign"><input type="checkbox" name="assign" checked> En faire mon personnage</label>` : ""}`;
  }

  /* ── Saisies ──────────────────────────────────────────────────────── */
  #onChange(event) {
    const t = event.target, s = this.pc, num = () => Math.max(0, Math.floor(Number(t.value) || 0));
    if (t.dataset.life) { s.life.sel[t.dataset.life] = Number(t.value); refreshLife(s); }
    else if (t.dataset.event) { s.life.events[t.dataset.event][t.dataset.slot] = makeEvent(s, t.value); refreshLife(s); }
    else if (t.dataset.learn) { s.life.events[t.dataset.learn][t.dataset.slot].skill = t.value; refreshLife(s); }
    else if (t.dataset.die) G.placeDie(s, t.dataset.die, Number(t.value));
    else if (t.name === "homeland") G.setHomeland(s, t.value || null);
    else if (t.name === "name") s.name = t.value;
    else if (t.name === "age") { s.age = num() || null; if (s.life.on) completeLife(s); }
    else if (t.name === "coin") s.coin = t.value === "" ? null : num();
    else if (["statCustom", "profCustom", "pickupCustom"].includes(t.name)) { s[t.name] = Math.min(200, num()); if (t.name === "statCustom") { s.stats = {}; G.initStats(s); } }
    else return;
    this.render();
  }

  /* ── Jets réels, visibles dans le chat ────────────────────────────── */
  async #roll(formula, flavor) {
    const roll = await new Roll(formula).evaluate();
    try { await roll.toMessage({ speaker: { alias: this.pc.name || game.user.name }, flavor }); }
    catch (error) { console.warn(`${MODULE_ID} | jet non affiché dans le chat`, error); }  // le résultat reste valable
    return roll;
  }
  async #rollStatDice() {
    const roll = await this.#roll("9d10rr<3", "Création de personnage : caractéristiques");
    const dice = roll.dice[0].results.filter(r => r.active).map(r => r.result);
    return dice.length === 9 && dice.every(v => v >= 3) ? dice : rollStats();
  }
  async #rollCoinDice(mult) { return (await this.#roll(`2d6 * ${mult}`, "Création de personnage : argent de départ")).total; }

  /* ── Actions ──────────────────────────────────────────────────────── */
  #show(step) { if (this.#ready(step)) { this.step = step; this.render(); } }
  static #go(_e, t) { this.#show(t.dataset.step); }
  static #next() { this.#show(STEPS[STEPS.findIndex(s => s[0] === this.step) + 1]?.[0] ?? this.step); }
  static #back() { this.#show(STEPS[Math.max(0, STEPS.findIndex(s => s[0] === this.step) - 1)][0]); }
  static #statMethod(_e, t) { G.setStatMethod(this.pc, t.dataset.id); this.render(); }
  static #skillMethod(_e, t) { if (this.pc.skillMethod !== t.dataset.id) Object.assign(this.pc, { skillMethod: t.dataset.id, ranks: {}, pickup: {} }); this.render(); }

  async #generate(fresh) {
    if (this.busy) return;
    this.busy = true;
    try {
      if (fresh) G.reset(this.pc);
      await G.complete(this.pc, this.opts);
      this.step = "summary";
    } catch (error) { console.error(MODULE_ID, error); ui.notifications.error("La génération a échoué. Détails dans la console (F12)."); }
    finally { this.busy = false; this.render(); }
  }
  static #complete() { return this.#generate(false); }
  static #regenerate() { return this.#generate(true); }

  static #race(_e, t) { G.setRace(this.pc, t.dataset.id); this.render(); }
  static #randomRace() { this.pc.race = this.pc.race ?? null; const p = this.pc.profession; G.setRace(this.pc, G.randomRace(p && !PROFESSIONS[p].witcher && !PROFESSIONS[p].bond ? this.pc : { profession: null }, this.opts)); this.render(); }
  static #profession(_e, t) { G.setProfession(this.pc, t.dataset.id); this.render(); }
  static #randomProfession() { G.setProfession(this.pc, G.randomProfession(this.pc, this.opts)); this.render(); }
  static #choice(_e, t) {
    const list = this.pc.choices[t.dataset.i] ??= [], i = list.indexOf(t.dataset.id);
    if (i >= 0) { list.splice(i, 1); delete this.pc.ranks[t.dataset.id]; } else { list.push(t.dataset.id); delete this.pc.pickup[t.dataset.id]; }
    this.render();
  }
  static #randomChoices() {
    this.pc.choices = autoChoices(this.pc);
    const keep = new Set([DEF, ...packageSkills(this.pc)]);
    for (const k of Object.keys(this.pc.ranks)) if (!keep.has(k)) delete this.pc.ranks[k];
    for (const k of keep) delete this.pc.pickup[k];
    this.render();
  }

  static #gender(_e, t) { this.pc.gender = t.dataset.id; this.render(); }
  static #randomIdentity(_e, t) {
    const s = this.pc;
    if (t.dataset.part === "gender") s.gender = Math.random() < .5 ? "f" : "m";
    if (t.dataset.part === "homeland") G.setHomeland(s, rollHomeland(s.race));
    if (t.dataset.part === "age") { s.age = G.randomAge(s); if (s.life.on) completeLife(s); }
    if (t.dataset.part === "name") { s.gender ??= Math.random() < .5 ? "f" : "m"; s.name = G.randomName(s); }
    this.render();
  }
  static #portrait() {
    const Picker = foundry.applications.apps.FilePicker.implementation;
    new Picker({ type: "image", current: this.pc.img, callback: path => { this.pc.img = path; this.render(); } }).render(true);
  }

  static #lifeOn() { this.pc.life.on = true; completeLife(this.pc); this.render(); }
  static #lifeOff() { this.pc.life.on = false; refreshLife(this.pc); this.render(); }
  static #lifeRoll() { this.pc.life.sel = {}; this.pc.life.events = []; completeLife(this.pc); this.render(); }
  static #rowRoll(_e, t) { rollRow(this.pc, t.dataset.id); refreshLife(this.pc); this.render(); }
  static #eventRoll(_e, t) { rollDecade(this.pc, Number(t.dataset.i)); refreshLife(this.pc); this.render(); }

  static async #rollDice() {
    if (this.busy) return;
    this.busy = true;
    try {
      const s = this.pc; s.rolled = await this.#rollStatDice();
      s.stats = s.profession ? autoStats(s) : Object.fromEntries(STATS.map((k, i) => [k, s.rolled[i]]));
    } finally { this.busy = false; }
    this.render();
  }
  static #statPip(_e, t) { this.#setStat(t.dataset.id, Number(t.dataset.n)); }
  static #statStep(_e, t) { this.#setStat(t.dataset.id, this.pc.stats[t.dataset.id] + Number(t.dataset.n)); }
  #setStat(k, v) {
    const s = this.pc, left = statMethod(s).points - statTotal(s);
    s.stats[k] = Math.max(1, Math.min(STAT_CAP, v, s.stats[k] + Math.max(0, left)));
    this.render();
  }
  static #autoStats() { this.pc.stats = autoStats(this.pc); this.render(); }
  static #fillStats() { G.fillStats(this.pc); this.render(); }
  static #resetStats() { this.pc.stats = {}; G.initStats(this.pc); this.render(); }

  static #skillPip(_e, t) {
    const s = this.pc, ranks = t.dataset.pool === "prof" ? s.ranks : s.pickup, k = t.dataset.id, n = Number(t.dataset.n);
    ranks[k] = ranks[k] === n ? n - 1 : n;                  // recliquer sur le dernier rang le retire
    if (!ranks[k]) delete ranks[k];
    refreshLife(s); this.render();
  }
  static #autoSkills() { this.pc.ranks = {}; this.pc.pickup = {}; G.fillSkills(this.pc, this.opts); this.render(); }
  static #fillSkills() { G.fillSkills(this.pc, this.opts); this.render(); }
  static #resetSkills() { this.pc.ranks = {}; this.pc.pickup = {}; refreshLife(this.pc); this.render(); }

  static #gear(_e, t) { const g = this.pc.gear, i = Number(t.dataset.i), at = g.indexOf(i); if (at >= 0) g.splice(at, 1); else g.push(i); this.render(); }
  static #randomGear() { this.pc.gear = []; G.fillGear(this.pc); this.render(); }
  static #magic(_e, t) { const m = this.pc.magic[t.dataset.i] ??= [], at = m.indexOf(t.dataset.id); if (at >= 0) m.splice(at, 1); else m.push(t.dataset.id); this.render(); }
  static #randomMagic(_e, t) { this.pc.magic[t.dataset.i] = []; const keep = this.pc.magic.map(x => [...(x ?? [])]); G.fillMagic(this.pc, this.opts.io.candidates); keep.forEach((x, i) => { if (i !== Number(t.dataset.i)) this.pc.magic[i] = x; }); this.render(); }
  static async #rollCoin() { if (this.busy) return; this.busy = true; try { this.pc.coin = await this.#rollCoinDice(PROFESSIONS[this.pc.profession].coin); } finally { this.busy = false; } this.render(); }

  /* ── Création ─────────────────────────────────────────────────────── */
  async prepareActor() {
    const s = this.pc, lib = this.#library, race = RACES[s.race], prof = PROFESSIONS[s.profession];
    const wanted = (s.magic ?? []).flat(), diagrams = [];
    if (s.life.on) for (const [n, pool] of [[s.life.diagrams, lib.commonDiagrams()], [s.life.witcherDiagrams, lib.witcherDiagrams().filter(e => !wanted.includes(e.uuid))]])
      for (let i = 0; i < n && pool.length; i++) diagrams.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].uuid);
    const copies = async list => (await Promise.all(list.map(lib.copy))).filter(Boolean);
    return buildActor(s, { raceItem: await lib.template("race", race), professionItem: await lib.template("profession", prof), find: lib.find,
      magicItems: await copies(wanted), diagramItems: await copies(diagrams), skillMap: CONFIG.WITCHER?.skillMap ?? null });
  }
  static async #create() {
    if (this.busy || this.issues().length) return;
    this.busy = true;
    const assign = this.element.querySelector('[name="assign"]')?.checked ?? false;
    this.render();
    try {
      const actor = await game.modules.get(MODULE_ID).api.createActor(await this.prepareActor(), { assign });
      if (!actor) return;
      ui.notifications.info(`${actor.name} est prêt.`);
      actor.sheet.render(true);
      await this.close();
    } catch (error) {
      console.error(MODULE_ID, error);
      ui.notifications.error(`La fiche n’a pas pu être créée : ${error.message}`);
    } finally { this.busy = false; if (this.rendered) this.render(); }
  }
}
