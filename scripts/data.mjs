/* Données de création, tirées des livres (pages entre parenthèses).
 * Aucune dépendance à Foundry : ce fichier est aussi lu par les tests. */

export const MODULE_ID = "dm-createur-personnage";
export const SYSTEM_ID = "witcher-ttrpg-death-march";
const ASSETS = `systems/${SYSTEM_ID}/assets`;

export const STATS = ["int", "ref", "dex", "body", "spd", "emp", "cra", "will", "luck"];

export const STAT_LABELS = {
  int: ["INT", "Intelligence"], ref: ["RÉF", "Réflexes"], dex: ["DEX", "Dextérité"],
  body: ["COR", "Corps"], spd: ["VIT", "Vitesse"], emp: ["EMP", "Empathie"],
  cra: ["TECH", "Technique"], will: ["VOL", "Volonté"], luck: ["CHA", "Chance"]
};

export const STAT_LEVELS = [[2, "Inepte"], [4, "Ordinaire"], [6, "Compétent"], [8, "Héroïque"], [10, "Incroyable"], [12, "Légendaire"], [99, "Surhumain"]];

/* ── Méthodes (LdB p. 47 et 49 ; Seigneurs & Fiefs p. 4) ─────────────── */
export const STAT_METHODS = [
  { id: "roll",   label: "Tirage aux dés",        value: "9d10",  points: null, hint: "Neuf d10, les 1 et les 2 sont relancés. Tu places ensuite chaque résultat où tu veux.", source: "LdB p. 47" },
  { id: "p60",    label: "Partie ordinaire",      value: "60",    points: 60,   hint: "Des gens normaux pris dans quelque chose de trop grand.", source: "LdB p. 47" },
  { id: "p70",    label: "Partie expérimentée",   value: "70",    points: 70,   hint: "Des personnages qui connaissent déjà leur métier.", source: "LdB p. 47" },
  { id: "p75",    label: "Partie de héros",       value: "75",    points: 75,   hint: "Des personnages nettement au-dessus du commun.", source: "LdB p. 47" },
  { id: "p80",    label: "Partie de légendes",    value: "80",    points: 80,   hint: "Des personnages dont on chante déjà les exploits.", source: "LdB p. 47" },
  { id: "npc",    label: "PNJ ordinaire",         value: "30",    points: 30,   noLuck: true, hint: "Un habitant du Continent, sans Chance.", source: "Seigneurs & Fiefs p. 4" },
  { id: "custom", label: "Total choisi par le MJ", value: "…",    points: "custom", hint: "Règle maison : tu fixes le total.", source: "Hors règles" }
];

export const SKILL_METHODS = [
  { id: "book",   label: "Règle du livre", value: "44 + INT + RÉF", prof: 44, pickup: "intref", hint: "44 points dans la profession, puis INT + RÉF points dans les compétences acquises.", source: "LdB p. 49" },
  { id: "npc",    label: "PNJ ordinaire",  value: "44", prof: 44, pickup: 0, hint: "44 points dans la profession, aucune compétence acquise.", source: "Seigneurs & Fiefs p. 4" },
  { id: "custom", label: "Totaux choisis par le MJ", value: "…", prof: "custom", pickup: "custom", hint: "Règle maison : tu fixes les deux totaux.", source: "Hors règles" }
];

export const SKILL_CAP = 6;    // LdB p. 49 : plafond à la création, hors bonus de race
export const STAT_CAP = 10;

/* Copie de secours de la carte du système ; en jeu, CONFIG.WITCHER.skillMap prime. */
export const SKILLS = {
  awareness: ["int", 1, "Vigilance"], business: ["int", 1, "Négoce"], deduction: ["int", 1, "Déduction"], education: ["int", 1, "Éducation"],
  commonspeech: ["int", 2, "Langue commune"], eldersp: ["int", 2, "Langue ancienne"], elderspskellige: ["int", 2, "Langue ancienne (Skellige)"],
  dwarven: ["int", 2, "Langue naine"], nilfgaardian: ["int", 2, "Langue nilfgaardienne"], monster: ["int", 2, "Connaissance des monstres"],
  socialetq: ["int", 1, "Étiquette"], streetwise: ["int", 1, "Connaissance de la rue"], tactics: ["int", 2, "Tactique"], teaching: ["int", 1, "Enseignement"], wilderness: ["int", 1, "Survie"],
  brawling: ["ref", 1, "Bagarre"], dodge: ["ref", 1, "Esquive"], melee: ["ref", 1, "Mêlée"], riding: ["ref", 1, "Équitation"], sailing: ["ref", 1, "Navigation"],
  smallblades: ["ref", 1, "Lames courtes"], staffspear: ["ref", 1, "Bâton/Lance"], swordsmanship: ["ref", 1, "Escrime"],
  archery: ["dex", 1, "Archerie"], athletics: ["dex", 1, "Athlétisme"], crossbow: ["dex", 1, "Arbalète"], sleight: ["dex", 1, "Adresse"], stealth: ["dex", 1, "Discrétion"],
  physique: ["body", 1, "Physique"], endurance: ["body", 1, "Résilience"],
  charisma: ["emp", 1, "Charisme"], deceit: ["emp", 1, "Tromperie"], finearts: ["emp", 1, "Beaux-arts"], gambling: ["emp", 1, "Jeu"], grooming: ["emp", 1, "Stylisme"],
  perception: ["emp", 1, "Psychologie"], leadership: ["emp", 1, "Commandement"], persuasion: ["emp", 1, "Persuasion"], performance: ["emp", 1, "Représentation"], seduction: ["emp", 1, "Séduction"],
  courage: ["will", 1, "Courage"], hexweave: ["will", 2, "Envoûtement"], intimidation: ["will", 1, "Intimidation"], spellcast: ["will", 2, "Incantation"],
  resistmagic: ["will", 2, "Résistance à la magie"], resistcoerc: ["will", 1, "Résistance à la contrainte"], ritcraft: ["will", 2, "Rituels"],
  alchemy: ["cra", 2, "Alchimie"], crafting: ["cra", 2, "Artisanat"], disguise: ["cra", 1, "Déguisement"], firstaid: ["cra", 1, "Premiers soins"],
  forgery: ["cra", 1, "Contrefaçon"], picklock: ["cra", 1, "Crochetage"], trapcraft: ["cra", 2, "Fabrication de pièges"]
};

export const LANGUAGES = ["commonspeech", "eldersp", "elderspskellige", "nilfgaardian", "dwarven"];
export const COMBAT_SKILLS = ["brawling", "melee", "smallblades", "staffspear", "swordsmanship", "archery", "crossbow"];
export const INT_SKILLS = Object.keys(SKILLS).filter(k => SKILLS[k][0] === "int");

/* ── Races (LdB p. 21-24, Seigneurs & Fiefs p. 9) ────────────────────── */
/* `mods` et `skills` servent à l'affichage et au calcul des points : les
 * bonus réels sont portés par les effets de l'objet race. */
export const RACES = {
  humain:    { name: "Humain", label: "Humain", source: "LdB p. 24", img: `${ASSETS}/races/human.png`, age: [18, 50], magic: true,
               mods: {}, skills: { deduction: 1 }, lean: { emp: .5, int: .5 },
               perks: ["Digne de confiance", "Ingéniosité : +1 en Déduction", "Obstination"],
               social: ["Égal", "Égal", "Égal", "Haï", "Toléré"] },
  elfe:      { name: "Elfe", label: "Elfe", source: "LdB p. 23", img: `${ASSETS}/races/elf.png`, age: [25, 120], magic: true,
               mods: {}, skills: { finearts: 1, archery: 2 }, lean: { dex: 1.5, emp: .5, spd: .5 },
               perks: ["Artiste : +1 en Beaux-arts", "Tireur d’élite : +2 en Archerie", "Affinité naturelle"],
               social: ["Haï", "Égal", "Égal", "Égal", "Égal"] },
  nain:      { name: "Nain", label: "Nain", source: "LdB p. 23", img: `${ASSETS}/races/dwarf.png`, age: [25, 120], magic: false,
               mods: {}, skills: { physique: 1, business: 1 }, lean: { body: 1.5, cra: 1, spd: -1 },
               perks: ["Robuste : protection naturelle de 2", "Fort : +1 en Physique, +25 d’encombrement", "Œil d’artisan : +1 en Négoce"],
               social: ["Toléré", "Égal", "Égal", "Égal", "Égal"] },
  halfelin:  { name: "Halfelin", label: "Halfelin", source: "Seigneurs & Fiefs p. 9", supplement: true, img: `${ASSETS}/races/halfling.png`, age: [20, 80], magic: false,
               mods: {}, skills: { athletics: 1, wilderness: 2, resistmagic: 0 }, lean: { dex: 1.5, int: .5, body: -.5 },
               perks: ["Agile : +1 en Athlétisme", "Peuple agreste : +2 en Survie", "Résilience magique"],
               social: ["Toléré", "Égal", "Égal", "Égal", "Égal"] },
  sorceleur: { name: "Sorceleur", label: "Sorceleur", source: "LdB p. 22", img: `${ASSETS}/races/witcher.png`, age: [50, 260], magic: false, witcher: true,
               mods: { ref: 1, dex: 1, emp: -4 }, skills: { awareness: 1 }, lean: {},
               perks: ["Sens aiguisés : +1 en Vigilance", "Mutation résistante", "Émotions émoussées : EMP −4 (minimum 1)", "Réflexes fulgurants : RÉF +1, DEX +1"],
               social: ["Haï et craint", "Haï et craint", "Toléré", "Toléré", "Toléré"] }
};
export const TERRITORIES = ["Nord", "Nilfgaard", "Skellige", "Dol Blathanna", "Mahakam"];
export const MAGE_SOCIAL = ["Haï et craint", "Toléré", "Toléré", "Égal", "Toléré"];

/* ── Origines (LdB p. 25) ────────────────────────────────────────────── */
const H = (region, lang) => (id, name, skill) => ({ id, name, region, lang, skill });
const nord = H("nord", "commonspeech"), nil = H("nilfgaard", "nilfgaardian");
export const HOMELANDS = [
  nord("redania", "Redania", "education"), nord("kaedwen", "Kaedwen", "endurance"), nord("temeria", "Temeria", "charisma"),
  nord("aedirn", "Aedirn", "crafting"), nord("lyria", "Lyrie et Rivie", "resistcoerc"), nord("kovir", "Kovir et Poviss", "business"),
  { id: "skellige", name: "Skellige", region: "nord", lang: "elderspskellige", skill: "courage" },
  nord("cidaris", "Cidaris", "sailing"), nord("verden", "Verden", "wilderness"), nord("cintra", "Cintra", "perception"),
  nil("coeur", "Cœur de Nilfgaard", "deceit"),
  nil("vicovaro", "Vicovaro", "education"), nil("angren", "Angren", "wilderness"), nil("nazair", "Nazair", "brawling"),
  nil("mettina", "Mettina", "riding"), nil("magturga", "Mag Turga", "endurance"), nil("gheso", "Gheso", "stealth"),
  nil("ebbing", "Ebbing", "deduction"), nil("maecht", "Maecht", "charisma"), nil("gemmeria", "Gemmeria", "intimidation"), nil("etolia", "Etolia", "courage"),
  { id: "dolblathanna", name: "Dol Blathanna", region: "anciens", lang: "eldersp", skill: "socialetq", races: ["elfe", "halfelin"] },
  { id: "mahakam", name: "Mahakam", region: "anciens", lang: "dwarven", skill: "crafting", races: ["nain", "halfelin"] }
];
export const REGION_LABELS = { nord: "Royaumes du Nord", nilfgaard: "Empire de Nilfgaard", anciens: "Terres des races anciennes" };

/* ── Équipement ──────────────────────────────────────────────────────── */
/* [libellé, nom(s) anglais recherché(s) dans les objets, quantité] */
const G = (label, names, qty = 1) => ({ label, names: [].concat(names), qty });
const components = n => G(`Composantes (${n} couronnes)`, [], 1);
const dagger = G("Dague", "Dagger"), hourglass = G("Sablier", "Hourglass"), alchemySet = G("Matériel d’alchimie", "Alchemy Set"), staff = G("Bâton", "Staff"),
  mirror = G("Miroir à main", "Hand Mirror"), pouch = G("Bourse de ceinture", "Belt Pouch"), garter = G("Fourreau de jarretière", "Sheath, Garter"), writing = G("Nécessaire d’écriture", "Writing Kit"),
  journal = G("Journal", "Journal/Ledger"), lockedJournal = G("Journal cadenassé", "Journal/Ledger"), knives = G("Couteaux de lancer", "Throwing Knife", 5), satchel = G("Sacoche", "Satchel"),
  makeup = G("Trousse de maquillage", "Makeup Kit"), holy = G("Symbole sacré", "Holy Symbol"), surgeon = G("Trousse de chirurgien", "Surgeon's Kit"), secret = G("Poche secrète", "Secret Pocket"),
  merchantTools = G("Outils de marchand", "Merchant's Tools"), bigTent = G("Grande tente", "Tent, Large"), horse = G("Cheval", "Horse"), cold = G("Vêtements pour temps froid", "Cold Weather Clothing"),
  crossbow = { label: "Arbalète et 20 carreaux", names: ["Crossbow"], qty: 1, extra: [G("Carreaux", "Standard, Ammo", 20)] };

/* ── Professions ─────────────────────────────────────────────────────── */
/* sw : poids des compétences pour la répartition automatique (5 par défaut,
 * « def » = compétence exclusive). pickup : compétences acquises plausibles. */
export const PROFESSIONS = {
  barde: { name: "Barde", source: "LdB p. 38", img: "bard.png", vigor: 0, def: "Busking", defStat: "emp",
    skills: ["charisma", "deceit", "performance", "perception", "persuasion", "streetwise", "finearts", "seduction", "socialetq"], choices: [{ choose: 1, options: LANGUAGES, label: "Langue" }],
    stats: { emp: 10, int: 7, ref: 5, dex: 5, will: 5, spd: 4, body: 3, cra: 3, luck: 4 }, sw: { def: 9, performance: 9, charisma: 7, finearts: 6, persuasion: 6, streetwise: 4 },
    pickup: { dodge: 9, smallblades: 7, awareness: 6, athletics: 4, gambling: 5, riding: 3, resistcoerc: 4, education: 4, grooming: 4, sleight: 4 },
    coin: 120, pick: 5, gear: [G("Plateau de poker aux dés", "Dice Poker Board"), G("Jeu de gwynt", "Gwent Deck"), mirror, G("Instrument de musique", "Instrument"), G("Flasque d’alcool", "Flask of Spirits"), dagger, G("Parfum", "Perfume/Cologe"), pouch, garter, lockedJournal] },
  artisan: { name: "Artisan", source: "LdB p. 39", img: "craftsman.png", vigor: 0, def: "Patch Job", defStat: "cra",
    skills: ["crafting", "business", "athletics", "endurance", "physique", "streetwise", "finearts", "alchemy", "education", "persuasion"], choices: [],
    stats: { cra: 10, body: 7, int: 6, will: 5, ref: 4, dex: 4, emp: 4, spd: 3, luck: 3 }, sw: { def: 9, crafting: 10, alchemy: 6, physique: 6, business: 5, finearts: 3, streetwise: 3 },
    pickup: { dodge: 8, melee: 8, awareness: 5, brawling: 5, resistcoerc: 4, trapcraft: 4, firstaid: 4, courage: 3, crossbow: 4 },
    coin: 120, pick: 5, gear: [G("Forge de rétameur", "Tinker's Forge"), merchantTools, G("Épée longue en fer", "Iron Longsword"), G("Outils d’artisan", "Crafting Tools"), alchemySet, hourglass, G("Petit coffre", "Wooden Chest"), G("Masse", "Mace"), components(50), G("Cadenas", "Lock")] },
  criminel: { name: "Criminel", source: "LdB p. 40", img: "criminal.png", vigor: 0, def: "Practiced Paranoia", defStat: "int",
    skills: ["sleight", "picklock", "streetwise", "forgery", "deceit", "stealth", "intimidation", "smallblades", "athletics", "awareness"], choices: [],
    stats: { dex: 10, ref: 8, int: 7, cra: 6, spd: 6, emp: 5, will: 4, body: 4, luck: 4 }, sw: { def: 7, stealth: 9, smallblades: 8, sleight: 7, awareness: 6, picklock: 7, forgery: 3, intimidation: 4 },
    pickup: { dodge: 10, disguise: 5, gambling: 4, crossbow: 5, persuasion: 4, resistcoerc: 5, brawling: 5, trapcraft: 3, perception: 4, business: 3 },
    coin: 100, pick: 5, gear: [G("Dés pipés", "Loaded Dice"), G("Lanterne sourde", "Lantern, Bullseye"), secret, G("Outils de voleur", "Thieves' Tools"), G("Fourreau de manche", "Sheath, Sleeve"), G("Stylet", "Stiletto"), G("Coup-de-poing", "Brass Knuckles"), knives, G("Chloroforme", "Chloroform"), satchel] },
  docteur: { name: "Docteur", source: "LdB p. 41", img: "Doctor.png", vigor: 0, def: "Healing Hands", defStat: "cra",
    skills: ["resistcoerc", "charisma", "socialetq", "courage", "perception", "wilderness", "business", "deduction", "smallblades", "alchemy"], choices: [],
    stats: { cra: 10, int: 8, will: 6, emp: 6, ref: 4, dex: 4, body: 4, spd: 3, luck: 3 }, sw: { def: 11, alchemy: 8, deduction: 6, perception: 5, business: 3, socialetq: 3, smallblades: 5 },
    pickup: { dodge: 8, education: 7, awareness: 5, firstaid: 2, endurance: 4, persuasion: 4, riding: 3, resistmagic: 2, athletics: 3 },
    coin: 150, pick: 5, gear: [G("Poudre coagulante", "Clotting Powder", 10), G("Fluide stérilisant", "Sterilizing Fluid", 10), G("Herbes anesthésiantes", "Numbing Herbs", 10), surgeon, writing, hourglass, G("Bougies", "Candles", 10), G("Couverture", "Blanket"), bigTent, dagger] },
  mage: { name: "Mage", source: "LdB p. 42", img: "mage.png", vigor: 5, def: "Magical Training", defStat: "int", magicUser: true,
    skills: ["perception", "spellcast", "hexweave", "resistmagic", "staffspear", "education", "ritcraft", "socialetq", "seduction", "grooming"], choices: [],
    stats: { will: 10, int: 9, emp: 6, ref: 5, body: 4, dex: 4, spd: 4, cra: 3, luck: 3 }, sw: { def: 8, spellcast: 14, hexweave: 6, ritcraft: 6, resistmagic: 6, staffspear: 7, education: 5, seduction: 3, grooming: 2, socialetq: 4 },
    pickup: { dodge: 10, awareness: 6, courage: 4, persuasion: 5, deceit: 5, resistcoerc: 5, deduction: 4, alchemy: 4, athletics: 3, intimidation: 3 },
    magic: [{ n: 5, kind: "spell", form: "spell", tier: "novice", label: "Sorts de novice" }, { n: 1, kind: "ritual", tier: "novice", label: "Rituel de novice" }, { n: 1, kind: "hex", tier: "low", label: "Envoûtement de danger faible" }],
    coin: 200, pick: 5, gear: [hourglass, makeup, pouch, writing, mirror, dagger, staff, garter, journal, components(100)] },
  hommedarmes: { name: "Homme d’armes", source: "LdB p. 43", img: "manatarms.png", vigor: 0, def: "Tough As Nails", defStat: "body",
    skills: ["wilderness", "courage", "physique", "intimidation", "dodge"], choices: [{ choose: 5, options: COMBAT_SKILLS, label: "Compétences de combat" }],
    stats: { ref: 10, body: 9, dex: 6, will: 6, spd: 6, int: 4, emp: 3, cra: 3, luck: 3 }, sw: { def: 7, dodge: 10, physique: 5, courage: 5, wilderness: 4, intimidation: 4 }, focusCombat: true,
    pickup: { awareness: 9, athletics: 7, endurance: 7, tactics: 4, riding: 5, firstaid: 4, resistcoerc: 5, stealth: 3, gambling: 3, streetwise: 2 },
    coin: 150, pick: 5, gear: [G("Kord", "Kord"), G("Lance", "Spear"), G("Hache de bataille", "Battle Axe"), knives, satchel, G("Coiffe de mailles", "Chain Coif"), G("Brigandine", "Brigandine"), G("Pantalon renforcé", "Armored Trousers"), crossbow, G("Targe en acier", "Steel Buckler")] },
  marchand: { name: "Marchand", source: "LdB p. 44", img: "merchant.png", vigor: 0, def: "Well Traveled", defStat: "int",
    skills: ["charisma", "smallblades", "education", "streetwise", "business", "persuasion", "perception", "gambling", "resistcoerc"], choices: [{ choose: 2, options: LANGUAGES, label: "Langues" }],
    stats: { emp: 9, int: 10, will: 6, ref: 4, cra: 4, dex: 4, body: 4, spd: 3, luck: 4 }, sw: { def: 7, business: 10, persuasion: 8, charisma: 6, perception: 5, streetwise: 5, gambling: 3 },
    pickup: { dodge: 9, crossbow: 7, awareness: 6, riding: 5, deceit: 5, socialetq: 4, wilderness: 4, endurance: 3, deduction: 4 },
    coin: 180, pick: 3, gear: [writing, merchantTools, bigTent, journal, crossbow, dagger, G("Charrette", "Cart"), { label: "Mule, charrette et 1000 couronnes d’articles courants", names: ["Mule"], qty: 1, extra: [G("Charrette", "Cart"), G("Marchandises (1000 couronnes d’articles courants)", [])] }] },
  pretre: { name: "Prêtre", source: "LdB p. 45", img: "priest.png", vigor: 2, def: "Initiate of the Gods", defStat: "emp", magicUser: true,
    skills: ["ritcraft", "leadership", "courage", "perception", "hexweave", "firstaid", "charisma", "wilderness", "teaching", "spellcast"], choices: [],
    stats: { will: 10, emp: 9, int: 5, cra: 5, ref: 4, body: 4, dex: 3, spd: 3, luck: 3 }, sw: { def: 7, spellcast: 13, ritcraft: 7, hexweave: 5, firstaid: 5, charisma: 5, teaching: 3 },
    pickup: { dodge: 9, staffspear: 8, awareness: 5, resistmagic: 5, resistcoerc: 4, persuasion: 5, education: 4, endurance: 4 },
    magic: [{ n: 2, kind: "spell", form: "invocation", tier: "novice", schools: ["preacher", "druid"], label: "Invocations de novice" }, { n: 2, kind: "ritual", tier: "novice", label: "Rituels de novice" }, { n: 2, kind: "hex", tier: "low", label: "Envoûtements de danger faible" }],
    coin: 75, pick: 5, gear: [holy, G("Fluide stérilisant", "Sterilizing Fluid", 5), alchemySet, surgeon, hourglass, dagger, staff, G("Poudre coagulante", "Clotting Powder", 5), G("Herbes anesthésiantes", "Numbing Herbs", 5), components(100)] },
  sorceleur: { name: "Sorceleur", source: "LdB p. 46", img: "witcher.png", vigor: 2, def: "Witcher Training", defStat: "int", witcher: true,
    skills: ["awareness", "deduction", "spellcast", "alchemy", "dodge", "wilderness", "swordsmanship", "athletics", "stealth", "riding"], choices: [],
    stats: { ref: 10, will: 7, dex: 7, body: 8, int: 6, spd: 6, cra: 6, emp: .3, luck: 3 }, sw: { def: 7, swordsmanship: 11, dodge: 8, spellcast: 8, alchemy: 6, awareness: 6, riding: 3, deduction: 3, stealth: 4 },
    pickup: { endurance: 7, physique: 6, courage: 5, resistmagic: 5, resistcoerc: 5, intimidation: 5, firstaid: 4, brawling: 4, crossbow: 5, monster: 2, smallblades: 3 },
    magic: [{ n: 5, kind: "spell", form: "sign", tier: "novice", all: true, label: "Signes de base" }, { n: 2, kind: "diagrams", type: "potion", label: "Formules de potion" }, { n: 2, kind: "diagrams", type: "oil", label: "Formules d’huile" }, { n: 1, kind: "diagrams", type: "decoction", label: "Formule de décoction" }],
    fixedGear: [G("Médaillon de sorceleur", "Wolf Medallion"), G("Épée de sorceleur en acier", "Witcher's Steel Sword"), G("Épée de sorceleur en argent", "Witcher's Silver Sword")],
    coin: 50, pick: 2, gear: [alchemySet, horse, knives, G("Arbalète de poing", "Hand Crossbow"), G("Gambison à double tissage", "Double Woven Gambeson")] },
  noble: { name: "Noble", source: "Seigneurs & Fiefs p. 10", supplement: true, img: "noble.png", vigor: 0, def: "Prestige", defStat: "",
    skills: ["leadership", "deceit", "education", "riding", "socialetq", "persuasion", "perception", "grooming", "awareness"], choices: [{ choose: 1, options: COMBAT_SKILLS, label: "Compétence de combat" }],
    stats: { emp: 10, int: 7, ref: 7, will: 6, body: 5, dex: 4, spd: 4, cra: 2, luck: 4 }, sw: { def: 7, leadership: 8, socialetq: 7, persuasion: 7, riding: 4, grooming: 3 }, focusCombat: true,
    pickup: { dodge: 10, resistcoerc: 6, courage: 5, tactics: 4, charisma: 6, athletics: 4, physique: 3, finearts: 3, gambling: 3, seduction: 4 },
    coin: 200, pick: 5, gear: [G("Bijou", "Jewelry"), horse, G("Eau de toilette", "Perfume/Cologe"), G("Encre invisible", "Invisible Ink"), G("Esboda", "Esboda"), lockedJournal, writing, secret, makeup, G("Vêtements à la mode", "Fashionable Clothing")] },
  druide: { name: "Druide", source: "A Tome of Chaos p. 67", supplement: true, img: "druid.png", vigor: 2, def: "Rite du chêne et du gui", defStat: "int", magicUser: true,
    skills: ["awareness", "endurance", "firstaid", "hexweave", "monster", "persuasion", "ritcraft", "spellcast", "teaching", "wilderness"], choices: [],
    stats: { will: 10, int: 9, body: 6, emp: 4, cra: 5, dex: 4, ref: 5, spd: 4, luck: 3 }, sw: { def: 8, spellcast: 13, wilderness: 8, ritcraft: 7, hexweave: 5, awareness: 6, monster: 4, teaching: 2, persuasion: 3 },
    pickup: { dodge: 9, staffspear: 8, stealth: 5, courage: 5, resistmagic: 4, athletics: 5, alchemy: 3, resistcoerc: 3 },
    magic: [{ n: 2, kind: "spell", form: "invocation", tier: "novice", schools: ["druid"], label: "Invocations de novice" }, { n: 2, kind: "ritual", tier: "novice", label: "Rituels de novice" }, { n: 2, kind: "hex", tier: "low", label: "Envoûtements de danger faible" }],
    coin: 75, coinNote: "valeur du Prêtre, le livre n’en donne pas pour le Druide", pick: 5, gear: [components(100), G("Sac de couchage", "Bedroll"), pouch, G("Bougies", "Candles", 5), cold, G("Faucille de druide", "Druid's Sickle"), G("Herbes anesthésiantes", "Numbing Herbs", 3), { label: "Pipe et tabac", names: ["Pipe"], qty: 1, extra: [G("Tabac", "Tobacco")] }, G("Sels", "Smelling Salts", 2), staff] },
  sorciere: { name: "Sorcière", source: "Création maison (PDF Profession - Sorcière)", supplement: true, homebrew: true, img: "druid.png", vigor: 4, def: "Tout a un prix", defStat: "will", magicUser: true,
    skills: ["alchemy", "staffspear", "education", "hexweave", "spellcast", "intimidation", "perception", "resistmagic", "ritcraft", "wilderness"], choices: [],
    stats: { will: 10, cra: 8, int: 7, emp: 5, ref: 5, body: 4, dex: 3, spd: 3, luck: 3 }, sw: { def: 9, hexweave: 10, alchemy: 8, spellcast: 8, ritcraft: 7, resistmagic: 5, staffspear: 5, education: 3 },
    pickup: { dodge: 9, awareness: 6, deceit: 5, courage: 4, firstaid: 5, resistcoerc: 5, persuasion: 4, stealth: 4, deduction: 3 },
    magic: [{ n: 2, kind: "spell", form: "spell", tier: "novice", label: "Sorts de novice" }, { n: 1, kind: "ritual", tier: "novice", label: "Rituel de novice" }, { n: 3, kind: "hex", tier: "low", label: "Envoûtements de danger faible" }],
    coin: 75, pick: 5, gear: [staff, G("Bougies", "Candles", 5), G("Chaudron", "Cauldron"), dagger, G("Herbes anesthésiantes", "Numbing Herbs", 5), journal, alchemySet, mirror, cold, components(100)] }
};
for (const p of Object.values(PROFESSIONS)) p.img = `${ASSETS}/professions/${p.img}`;

/* ── Noms : les exemples du livre (p. 36), complétés dans le même esprit ── */
export const NAMES = {
  nordling:  { m: ["Olsen", "Dagread", "Adalbert", "John", "Carduin", "Aplegatt", "Bernard", "Vernon", "Konrad", "Radomir", "Tomas", "Jaromir", "Otto", "Mikul", "Borys", "Hubert"],
               f: ["Agnès", "Marta", "Rosa", "Bianka", "Adela", "Klara", "Otylia", "Renata", "Milena", "Hanna", "Johanna", "Sabina", "Edwina", "Mila", "Lidia", "Greta"],
               s: ["de Maribor", "d’Aldersburg", "de Wyzima", "de Kerack", "d’Oxenfurt", "de Carreras", "de Tretogor", "d’Ellander", "de Rinde", "de Gors Velen", "de Vengerberg", "de Lyrie", "d’Ard Carraigh", "de Blaviken", "Holt", "Brandt"] },
  nilfgaard: { m: ["Taliesin", "Wynn", "Yorath", "Brynmor", "Liam", "Morvran", "Cahir", "Vattier", "Rhys", "Owain", "Emrys", "Gwilym"],
               f: ["Aelwen", "Carys", "Deryn", "Cynthia", "Rhiannon", "Glynnis", "Eirlys", "Morwen", "Assire", "Seren", "Ceinwen", "Tegan"],
               s: ["var Attre", "aep Muir Moss", "var Ceallach", "aep Dahy", "van Canten", "var Emreis", "aep Llwyd", "de Rideaux", "var Gwynedd", "aep Tewdr", "var Roel", "aep Maelor"] },
  skellige:  { m: ["Sigurd", "Aksel", "Ragnar", "Olaf", "Hakon", "Einar", "Torgeir", "Leif", "Halvard", "Sven", "Bjarne", "Ulf"],
               f: ["Laila", "Brynhild", "Astrid", "Sigrun", "Ingrid", "Hjordis", "Ragna", "Solveig", "Gudrun", "Freydis", "Yrsa", "Tove"],
               s: ["Longue-Barbe", "d’An Skellig", "de Kaer Trolde", "Brise-Lames", "d’Undvik", "le Balafré|la Balafrée", "de Spikeroog", "Dent-de-Morse", "de Faroe", "Main-de-Fer", "d’Hindarsfjall", "Vent-du-Nord"] },
  elfe:      { m: ["Yaevinn", "Iorveth", "Filavandrel", "Ge’els", "Nithral", "Isengrim", "Ciaran", "Eldain", "Galarr", "Echel", "Laerion", "Ithlinel"],
               f: ["Aelirenn", "Shiadhal", "Toruviel", "Ida", "Enid", "Francesca", "Vaneigh", "Mirwen", "Etriel", "Aenyeweddien", "Sirssa", "Neyrell"],
               s: ["aén Fidháil", "Emean aep Sivney", "aep Aevenien", "Feainnewedd", "aep Dearbh", "an Gleanna", "Craobhin", "aep Seidhe", "Gwynvael", "aén Tirnalia"] },
  nain:      { m: ["Rodolf", "Zoltan", "Yarpen", "Barclay", "Brouver", "Golan", "Rhundurin", "Munro", "Caleb", "Yannick", "Ferenc", "Bálint"],
               f: ["Dagna", "Ilona", "Zsófia", "Marika", "Gudora", "Boglárka", "Hilda", "Orsolya", "Katalin", "Berta", "Etelka", "Réka"],
               s: ["Kazmer", "Chivay", "Zigrin", "Hoog", "Els", "Dahlberg", "Stratton", "Vivaldi", "Bruys", "Szabó", "Kovács", "Varga"] },
  halfelin:  { m: ["Dainty", "Bernie", "Franklin", "Milo", "Rufus", "Tellico", "Hugo", "Corin", "Jasper", "Perrin"],
               f: ["Petunia", "Tangerinka", "Gardenia", "Incarvilia", "Rosie", "Primula", "Marguerite", "Dahlia", "Myrtille", "Capucine"],
               s: ["Bibervelt", "Hofmeier", "Biberveldt", "Meunier", "Bellerive", "Champ-d’Orge", "Tonnelet", "Hayward", "Baldenvegg", "Pré-Vert"] }
};

export const GENDERS = [["f", "Femme"], ["m", "Homme"]];
