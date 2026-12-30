/* Parcours de vie (LdB p. 25-36) et parcours de sorceleur (p. 238-245).
 * Les textes sont résumés ; les tables, les chances et les effets sont ceux du livre. */
import { HOMELANDS, INT_SKILLS, COMBAT_SKILLS, SKILLS, RACES } from "./data.mjs";
import { d, pick, packageSkills } from "./rules.mjs";

const o = (label, text = "", extra = {}) => ({ label, text, w: 1, ...extra });
const wide = (n, opt) => ({ ...opt, w: n });

/* ── Famille (p. 25-28), une colonne par région ──────────────────────── */
const FAMILY_OK = { label: "Famille unie et en vie", text: "Rien de grave n’a frappé ta famille.", w: 10 };
const PARENTS_OK = { label: "Parents en vie", text: "Tes parents sont toujours là.", w: 10 };
const FAMILY = {
  nord: [o("Dispersée par les guerres", "Tu ignores où se trouvent la plupart des tiens."), o("Emprisonnée", "Accusée à tort ou à raison ; toi seul as pu t’échapper."), o("Maison maudite", "Les récoltes meurent ou les spectres rôdent : il a fallu partir."), o("Tombée dans le crime", "Ruinés par les guerres, les tiens ont survécu comme ils ont pu."), o("Criblée de dettes", "Jeu ou faveurs : ta famille a un besoin urgent d’argent."), o("En querelle", "Une autre famille vous hait, et plus personne ne sait pourquoi."), o("Détestée de tous", "Un acte, ou une lâcheté, vous a mis la ville à dos."), o("Massacrée par des bandits", "Tout a disparu en un jour. Tu restes seul."), o("Un lourd secret", "S’il était découvert, il vous perdrait tous."), o("Déchirée", "Les tiens se méprisent et ne se parlent plus.")],
  nilfgaard: [o("Asservie pour crimes", "Toute ta famille sert un maître ; toi seul y as échappé."), o("Exilée au Korath", "Tu as passé ton enfance à survivre dans le désert."), o("Tuée par un mage renégat", "Vengeance ou goût du sang, tu es seul désormais."), o("Disparue", "Un jour, ils n’étaient plus là."), o("Exécutée pour trahison", "Tu es le seul à avoir évité la sentence."), o("Déchue de son titre", "Chassés de chez vous, vous avez fini parmi le peuple."), o("Ternie par un parent mage", "Il a étalé son don comme un mage du Nord."), o("Déshonorée par ta faute", "Un geste, ou un échec, a sali ton nom et le leur."), o("Un lourd secret", "Tu dois le protéger au prix de ta vie."), o("Assassinée", "Quelqu’un les a fait éliminer. Ils gênaient, ou servaient d’appât.")],
  anciens: [o("Amie des humains", "On vous reproche votre sympathie pour les dh’oine."), o("Mise au ban", "Vos opinions vous ont fermé toutes les portes."), o("Morte dans les guerres du Nord", "Au combat, ou simplement sur le chemin des armées."), o("Vieille querelle", "Le motif est oublié depuis des siècles, pas la haine."), o("Déchue de son titre", "Expulsés, vous avez dû lutter pour survivre."), o("Devenue pillarde", "Les tiens attaquaient les villages humains pour manger."), o("Demeure hantée", "Trop de morts y sont tombés pendant la guerre."), o("Divisée par un humain", "Un mariage a coupé la famille en deux."), o("Tuée à la place de Scoia’tael", "Pendus ou massacrés, sans procès."), o("Descendante d’un traître", "Son nom pèse encore sur chaque rencontre.")]
};
const PARENTS = {
  nord: [o("Tués pendant les guerres du Nord", "Ton père sans doute, ta mère peut-être."), o("T’ont abandonné dans la nature", "Trop pauvres, ou trop jeunes."), o("Morts d’une malédiction", "Un mage, ou la haine de quelqu’un, en est la cause."), o("T’ont vendu", "Ils avaient plus besoin de cet argent que de toi."), o("Entrés dans un gang", "Tu as dû parfois travailler avec eux."), o("Tués par des monstres", "À toi de décider lesquels."), o("Exécutés à tort", "Boucs émissaires, ou au mauvais endroit au mauvais moment."), o("Morts de la peste", "Il n’y avait rien à faire, sinon les veiller."), o("Passés à Nilfgaard", "Contre un marché, ou simplement de nuit."), o("Enlevés par des nobles", "Un seigneur local avait remarqué ta mère.")],
  nilfgaard: [o("Père mort à la guerre", "Soldat de métier ou conscrit, le Nord l’a gardé."), o("Empoisonnés", "Un rival, ou quelqu’un qui voulait la place."), o("Emmenés par la police secrète", "On les a retrouvés pendus une semaine plus tard."), o("Tués par un mage renégat", "Ils avaient voulu le livrer à l’Empire."), o("Emprisonnés pour magie illégale", "Le crime était peut-être réel, peut-être inventé."), o("Exilés au Korath", "Les tuer aurait fait trop de bruit."), o("Maudits par un mage", "Il avait sans doute un compte à régler."), o("Partis sans un mot", "Tu n’as jamais su pourquoi."), o("Réduits en esclavage", "Un crime, ou un rival habile."), o("Envoyés au Nord comme espions", "Tu ignores où ils sont, mais ils servent l’Empereur.")],
  anciens: [o("Soupçonnés d’être Scoia’tael", "Les regards en coin ne cessent pas."), o("Traîtres aux leurs", "Ils ont vendu les anciennes races aux humains."), o("Morts de désespoir", "La gloire passée ne reviendrait pas, et ils le savaient."), o("Tués dans un pogrom", "Ils voyageaient. Leurs corps ont servi d’exemple."), o("Obsédés par la gloire passée", "Ils sacrifient tout à cette cause."), o("Exilés", "Pour un crime, ou pour une opinion."), o("Maudits", "La nature de la malédiction se décide avec le MJ."), o("T’ont confié à une autre famille", "Ils ne pouvaient pas te nourrir."), o("Engagés dans la Scoia’tael", "Ils se vengent des humains qui ont ruiné leur vie."), o("Morts dans un « accident »", "Un puissant ennemi a fini par trouver le moyen.")]
};
const luck = { effects: [{ stat: "luck", value: 1 }], gear: ["Porte-bonheur"] }, rep = (n, g) => ({ rep: n, gear: [g] }), acq = { contacts: "2 connaissances" }, diag = { diagrams: 3 };
const STATUS = {
  nord: [o("Aristocratie", "Un manoir, des serviteurs et l’obligation de faire bonne figure.", rep(2, "Titre de noblesse")), o("Adopté par un mage", "Le confort, et un tuteur presque toujours absent.", { effects: [{ skill: "education", value: 1 }], gear: ["Chronique"] }), o("Chevaliers", "Ton destin était tracé dès la naissance.", rep(1, "Armoiries personnelles")), o("Famille de marchands", "Des cris, des marchandages et de l’argent.", acq), o("Famille d’artisans", "Le bruit de l’atelier, du matin au soir.", diag), wide(2, o("Famille d’artistes", "La troupe, la route ou le théâtre.", { contacts: "1 ami", gear: ["Instrument de musique"] })), wide(3, o("Famille de paysans", "Une vie simple, et dangereuse.", luck))],
  nilfgaard: [o("Aristocratie", "Un manoir et une éducation de cour.", rep(2, "Titre de noblesse")), o("Haut clergé", "Élevé parmi les prêtres du Grand Soleil.", { effects: [{ skill: "courage", value: 1 }], gear: ["Symbole sacré"] }), o("Chevaliers", "Tout ce luxe payait d’avance ton service à l’Empereur.", rep(1, "Armoiries personnelles")), o("Famille d’artisans", "Tu y as appris la valeur de la qualité.", diag), o("Famille de marchands", "Des denrées venues de tout l’Empire.", acq), wide(2, o("Né dans la servitude", "Tu ne possédais rien et tu travaillais beaucoup.", { gear: ["Oiseau ou serpent dressé"] })), wide(3, o("Famille de paysans", "Une ferme parmi des milliers d’autres.", luck))],
  anciens: [o("Aristocratie", "Un palais et le souvenir constant de la gloire perdue.", rep(2, "Titre de noblesse")), o("Nobles guerriers", "Tu devais égaler la réputation des tiens.", rep(1, "Armoiries personnelles")), o("Marchands", "Vie rude, mais l’artisanat ancien se vend toujours.", acq), o("Famille de scribes", "Vous protégiez l’histoire des anciennes races.", { effects: [{ skill: "education", value: 1 }], gear: ["Chronique"] }), o("Artistes", "Chansons, pièces et instruments à réparer.", { contacts: "1 ami", gear: ["Instrument de musique"] }), wide(2, o("Famille d’artisans", "Des palais anciens pour seule inspiration.", diag)), wide(3, o("Basse extraction", "Vous entreteniez les manoirs des autres.", luck))]
};
const f = (label, gear) => o(label, "", { gear: [gear] });
const FRIEND = {
  nord: [f("Une Église", "Texte sacré"), f("Un artisan", "Objet fait de tes mains"), f("Un comte", "Anneau d’argent"), f("Un mage", "Petit pendentif"), f("Une sorcière de village", "Poupée de magie noire"), f("Une personne maudite", "Totem sculpté"), f("Un artiste", "Programme de spectacle"), f("Un marchand", "Première pièce gagnée"), f("Un criminel", "Masque"), f("Un homme d’armes", "Trophée de bataille")],
  nilfgaard: [f("Le culte du Grand Soleil", "Masque de cérémonie"), f("Un paria", "Insigne coloré"), f("Un comte", "Collier d’argent"), f("Un mage", "Emblème"), f("Un enquêteur impérial", "Loupe"), f("Un chasseur de mages", "Anneau contenant du dimeritium"), f("Un homme d’armes", "Trophée de bataille"), f("Un artisan", "Babiole faite de tes mains"), f("Un monstre conscient", "Totem étrange"), f("Un artiste", "Cadeau d’un admirateur")],
  anciens: [f("Un humain", "Poupée de paille"), f("Un artisan", "Petit objet fait de tes mains"), f("Un noble guerrier", "Souvenir de bataille"), f("Une personne de haute naissance", "Chevalière"), f("Un artiste", "Programme de spectacle"), f("Un pillard", "Sacoche"), f("Un sage", "Livre de contes"), f("Un criminel", "Masque"), f("Un chasseur", "Trophée de chasse"), f("Un fermier des plaines", "Bêche")]
};

/* ── Style et valeurs (p. 36) ────────────────────────────────────────── */
const L = (...labels) => labels.map(x => o(x));
const STYLE = {
  personality: ["Personnalité", L("Secret", "Rebelle", "Violent", "Idéaliste", "Contemplatif", "Sévère", "Trompeur", "Amical", "Arrogant", "Nerveux")],
  clothing: ["Tenue", L("Un uniforme", "Tenue de voyage", "Beaux vêtements", "Vêtements en loques", "Tenue pratique", "Tenue traditionnelle", "Tenue révélatrice", "Vêtements lourds", "Tenue étrange", "Tenue flamboyante")],
  hair: ["Coiffure", L("Longs et lâchés", "Coupés court", "Coupés soi-même", "Tressés", "Longs et sauvages", "Chauve", "Courts et réguliers", "En bataille", "Coiffure élaborée", "Côtés rasés")],
  affectation: ["Signe distinctif", L("Trophées", "Bagues et bijoux", "Babioles", "Tatouages", "Peintures de guerre", "Cape sombre", "Bandanas vifs", "Bandeau sur l’œil", "Fourrures", "Insignes et plaques")],
  valued: ["Personne la plus chère", L("Un parent", "Un frère ou une sœur", "Un amour", "Un ami", "Toi-même", "Un animal", "Un mentor", "Une figure publique", "Un héros personnel", "Personne")],
  value: ["Valeur", L("L’argent", "L’honneur", "Ta parole", "Les plaisirs", "Le savoir", "La vengeance", "Le pouvoir", "L’amour", "La survie", "L’amitié")],
  feelings: ["Regard sur les gens", L("Des outils à utiliser", "Les miens, ça va ; les autres, au diable", "On ne peut jamais s’y fier", "Qu’ils fassent leurs preuves", "Neutre", "Neutre", "Les gens sont formidables", "Tous méritent de mourir", "Des porcs avides de plaisir", "Toute vie est précieuse")]
};

/* ── Sorceleurs (p. 238-240) ─────────────────────────────────────────── */
const W = {
  start: ["Âge d’entrée à l’école", [wide(2, o("Petite enfance", "Entre 1 et 2 ans : aucun souvenir auquel s’accrocher.", { trial: -2 })), wide(6, o("Jeune enfance", "Entre 4 et 6 ans : quelques souvenirs pour tenir.", { trial: 0 })), wide(2, o("Enfance tardive", "Entre 8 et 11 ans : des souvenirs qui t’ont porté.", { trial: 2 }))]],
  school: ["École", [
    wide(2, o("École du Loup", "Kaer Morhen. Aucun malus aux frappes puissantes.", { effects: [{ target: "strong", value: 3 }], medallion: "Wolf Medallion", icon: "wolf" })),
    wide(2, o("École du Griffon", "Kaer y Seren. +2 en Vigueur.", { effects: [{ target: "vigor", value: 2 }], medallion: "Griffin Medallion", icon: "griffin" })),
    wide(2, o("École du Chat", "Caravane de Dyn Marv. Immunisé aux tentatives de charme.", { medallion: "Cat Medallion", icon: "cat" })),
    wide(2, o("École de la Vipère", "Gorthwr Gwaed. Aucun malus au combat à deux armes.", { effects: [{ target: "offhand", value: 3 }], medallion: "Viper Medallion", icon: "viper" })),
    wide(2, o("École de l’Ours", "Haern Caduch. Pénalité d’armure totale réduite de 2.", { effects: [{ target: "ev", value: 2 }], medallion: "Bear Medallion", icon: "bear" }))]],
  training: ["Entraînement", [
    o("Blessé sur le parcours", "Ta jambe est restée raide.", { effects: [{ stat: "spd", value: -1 }] }), o("Savoir volé", "Tu as recopié un schéma secret.", { witcherDiagrams: 1 }), o("Un rival", "Un autre élève te hait encore.", { contacts: "1 ennemi sorceleur" }),
    o("Mutations faciles", "Ton corps s’est vite adapté.", { trial: 2 }), o("Retour de magie", "Un signe raté a abîmé ton corps.", { effects: [{ target: "vigor", value: -1 }] }), o("Major de ta classe", "Ton escrime n’a pas rouillé.", { effects: [{ skill: "swordsmanship", value: 1 }] }),
    o("Mauvaise réaction aux mutagènes", "La suite n’en a été que plus dure.", { trial: -2 }), o("Un ami", "Les épreuves ont scellé votre lien.", { contacts: "1 ami sorceleur" }), o("Blessé par le pendule", "Plusieurs os brisés, et un peu de raideur.", { effects: [{ stat: "ref", value: -1 }] }), o("Longues recherches", "Tu as vécu dans la bibliothèque.", { effects: [{ def: true, value: 1 }] })]],
  trial: ["Épreuves", [o("Presque fatales", "Ton corps et ton esprit en gardent des séquelles.", { effects: [{ stat: "emp", value: -1 }, { stat: "body", value: -1 }] }), wide(2, o("Mal supportées", "Tu as survécu, pas indemne.", { effects: [{ stat: "emp", value: -1 }] })), wide(6, o("Mutations correctes", "Il ne t’en reste que le souvenir de la douleur.")), o("Mutations supplémentaires", "Ton corps en redemandait.", { effects: [{ stat: "emp", value: 1 }, { stat: "dex", value: 1 }] })]],
  event: ["Événement marquant", [o("Un enfant de la Surprise", "Le droit de surprise t’a confié un enfant."), o("Traqué par un monstre conscient", "Une nuit, c’est toi qui étais le gibier."), o("Combat au côté d’un chevalier", "Il a changé ton regard sur les nobles."), o("Captif d’un mage", "Il voulait percer le secret de tes mutations."), o("Au service d’un noble", "Bien payé, à condition de te taire."), o("Au-delà des frontières", "Tu as vu des terres que presque personne ne connaît."), o("Un amour véritable", "Tu as failli poser tes épées."), o("Défense de la forteresse", "Tu as vu tomber tes frères autour de toi."), o("Mauvaise réputation", "Une ville sauvée s’est retournée contre toi."), o("Renommée", "Pour une fois, on t’a remercié.")]],
  now: ["Aujourd’hui", [o("Sorceleur attitré", "Une maison ou une guilde te paie un salaire modeste."), o("En quête de contrats", "Toujours sur la route, jamais bien loin de la faim."), wide(6, o("Ermite", "Le retour des monstres te ramène peu à peu parmi les hommes.")), o("Une vie normale", "Ou presque. Les voisins ne s’y font pas."), o("Criminel dangereux", "Moins de monstres : tu t’es mis à chasser les gens.")]],
  risk: ["Prise de risque", [o("Prudent", "Danger : 10 % par décennie."), o("Normal", "Danger : 25 % par décennie."), o("Non neutre", "Danger : 50 % par décennie."), o("Risqué", "Danger : 75 % par décennie.")]]
};

const regionOf = state => HOMELANDS.find(h => h.id === state.homeland)?.region ?? "nord";
const isWitcher = state => !!RACES[state.race]?.witcher;

function siblingOptions(state) {
  const n = k => o(`${k} frère${k > 1 ? "s" : ""} ou sœur${k > 1 ? "s" : ""}`, "", { siblings: k }), only = w => ({ label: "Enfant unique", text: "", w });
  if (state.race === "elfe") return [wide(2, n(1)), wide(2, n(2)), only(6)];
  const max = state.race === "nain" || regionOf(state) === "nilfgaard" ? 5 : 8;
  return [...Array.from({ length: max }, (_, i) => n(i + 1)), only(10 - max)];
}

/** Tables à choix unique, dans l'ordre du livre. */
export function lifeTables(state) {
  const r = regionOf(state), style = Object.entries(STYLE).map(([key, [label, options]]) => ({ key, label, options }));
  const own = RACES[state.race]?.lifeTables;                   // parcours propre à une extension
  if (own) return own(state, style);
  if (isWitcher(state)) return [...Object.entries(W).map(([key, [label, options]]) => ({ key, label, options })), ...style];
  return [
    { key: "family", label: "Famille", options: [FAMILY_OK, ...FAMILY[r]] },
    { key: "parents", label: "Parents", options: [PARENTS_OK, ...PARENTS[r]] },
    { key: "status", label: "Milieu d’origine", options: STATUS[r] },
    { key: "friend", label: "Influence majeure", options: FRIEND[r] },
    { key: "siblings", label: "Fratrie", options: siblingOptions(state) },
    ...style
  ];
}

export function rollOption(options, rng = Math.random, mod = 0) {
  const total = options.reduce((s, x) => s + x.w, 0);
  let roll = Math.max(1, Math.min(total, d(total, rng) + mod));
  for (let i = 0; i < options.length; i++) if ((roll -= options[i].w) <= 0) return i;
  return options.length - 1;
}
function trialMod(state) {
  const s = state.life.sel;
  return (W.start[1][s.start]?.trial ?? 0) + (W.training[1][s.training]?.trial ?? 0);
}
export function rollRow(state, key, rng = Math.random) {
  const t = lifeTables(state).find(x => x.key === key);
  if (t) state.life.sel[key] = rollOption(t.options, rng, key === "trial" ? trialMod(state) : 0);
}

/* ── Événements par décennie ─────────────────────────────────────────── */
const POSITION = [["un chasseur de primes", "une chasseuse de primes"], ["un mage", "une magicienne"], ["un mentor", "une mentore"], ["un ami d’enfance", "une amie d’enfance"], ["un artisan", "une artisane"], ["un ancien ennemi", "une ancienne ennemie"], ["un duc", "une duchesse"], ["un prêtre", "une prêtresse"], ["un soldat", "une soldate"], ["un barde", "une barde"]];
const MET = ["tu lui as sauvé la mise", "rencontre dans une taverne", "sauvetage : le tien", "tu as travaillé à son service", "vous avez été piégés ensemble", "vous avez dû collaborer", "tu as eu recours à ses services", "une soirée bien arrosée", "une rencontre de voyage", "vous avez combattu ensemble"];
const CLOSE = ["connaissance", "connaissance", "connaissance", "connaissance", "amitié", "amitié", "amitié proche", "amitié proche", "inséparables", "liés par un serment"];
const ENEMY = [["un ancien ami", "une ancienne amie"], ["un ancien amant", "une ancienne amante"], ["un parent", "une parente"], ["un ennemi d’enfance", "une ennemie d’enfance"], ["un cultiste", "une cultiste"], ["un barde", "une barde"], ["un soldat", "une soldate"], ["un bandit", "une bandite"], ["un duc", "une duchesse"], ["un mage", "une magicienne"]];
const CAUSE = ["une agression", "la perte d’un proche", "une humiliation", "une malédiction", "une accusation de sorcellerie", "un amour repoussé", "une terrible blessure", "un chantage", "des plans déjoués", "une attaque de monstre"];
const POWER = ["social", "social", "le savoir", "le savoir", "physique", "physique", "ses sbires", "ses sbires", "magique", "magique"];
const ESCAL = ["presque oublié", "presque oublié", "un coup dans le dos se prépare", "un coup dans le dos se prépare", "attaque à vue", "attaque à vue", "traque pour se venger", "traque pour se venger", "veut du sang", "veut du sang"];
const TRAGEDY = ["Enlevé par des bandits, et toujours captif.", "Disparu un jour, sans laisser de trace.", "Emprisonné ou exilé, peut-être à tort.", "Emporté par une puissante malédiction.", "Tu as dû le tuer de ta main.", "Mort de sa propre main, sans explication.", "Enlevé par un noble.", "Un rival t’a pris sa place.", "Tué par des monstres.", "Mage, sorceleur ou monstre conscient : c’était perdu d’avance."];
const PROBLEM = ["Sa famille et ses amis te détestent.", "Son métier se pratique au lit, et il compte bien continuer.", "Une malédiction mineure pèse sur votre couple.", "Une infidélité de trop.", "Sa jalousie est maladive.", "Vos disputes ne s’arrêtent jamais longtemps.", "Vous êtes rivaux de métier.", "L’un de vous est humain, l’autre non.", "Ton amour est déjà marié.", "Tes proches ne supportent pas ton amour."];
const TWIST = ["le monstre était un faux", "tout venait d’une malédiction", "le monstre était déjà mort", "ce n’était pas la bête annoncée", "on le voulait vivant", "l’employeur était coupable", "le monstre était inoffensif", "c’était un piège contre toi", "c’était bien pire qu’annoncé", "un mage tirait les ficelles"];

const FORTUNE = [
  ["Gros lot", (r) => { const c = d(10, r) * 100; return { text: `Un coup de chance t’a rapporté ${c} couronnes.`, money: c }; }],
  ["Un professeur", () => ({ text: "Un maître t’a formé : +1 dans une compétence d’INT, ou +2 si tu débutes.", learn: "int" })],
  ["Un noble te doit une faveur", () => ({ text: "1 faveur à réclamer à un ou une noble.", contacts: "1 faveur d’un noble" })],
  ["Un maître d’armes", () => ({ text: "Un soldat t’a entraîné : +1 dans une compétence de combat, ou +2 si tu débutes.", learn: "combat" })],
  ["Un sorceleur te doit une faveur", () => ({ text: "1 faveur à réclamer à un sorceleur.", contacts: "1 faveur d’un sorceleur" })],
  ["Compagnon de bandits", () => ({ text: "Une fois par mois, une bande peut te rendre service.", contacts: "1 faveur par mois d’une bande" })],
  ["Un animal apprivoisé", (r) => ({ text: d(10, r) <= 7 ? "Un chien sauvage te suit partout." : "Un loup te suit partout." })],
  ["Un mage te doit une faveur", () => ({ text: "1 faveur à réclamer à un mage puissant.", contacts: "1 faveur d’un mage" })],
  ["Béni par un prêtre", () => ({ text: "Un symbole sacré : +2 en Charisme auprès des fidèles de ce culte.", gear: ["Symbole sacré béni"] })],
  ["Adoubé", () => ({ text: "+2 de Réputation dans un royaume, où l’on te reconnaît comme chevalier.", rep: 2 })]
];
const accuse = r => { const x = d(10, r); return x <= 3 ? "vol" : x <= 5 ? "lâcheté ou trahison" : x <= 8 ? "meurtre" : x === 9 ? "crime odieux" : "sorcellerie illégale"; };
const MISFORTUNE = [
  ["Endetté", (r) => { const c = d(10, r) * 100; return { text: `Tu dois ${c} couronnes.`, debt: c }; }],
  ["En prison", (r) => ({ text: `${d(10, r)} mois derrière les barreaux, à tort ou à raison.` })],
  ["Dépendance", () => ({ text: "Tu as contracté une dépendance de ton choix (règles p. 32)." })],
  ["Un proche est mort", (r) => { const x = d(10, r); return { text: `Un amour, un ami ou un parent est mort : ${x <= 5 ? "un accident" : x <= 8 ? "des monstres" : "des bandits"}.` }; }],
  ["Fausse accusation", (r) => ({ text: `On t’accuse à tort : ${accuse(r)}.` })],
  ["Recherché", (r) => { const x = d(10, r); return { text: `Tu es recherché par ${x <= 3 ? "quelques gardes" : x <= 6 ? "tout un bourg" : x <= 8 ? "une grande ville" : "un royaume entier"}.` }; }],
  ["Trahison", (r) => { const x = d(10, r); return { text: x <= 3 ? "On te fait chanter." : x <= 7 ? "Un de tes secrets a été révélé." : "Un proche t’a trahi." }; }],
  ["Accident", (r) => { const x = d(10, r); return x <= 4 ? { text: "Tu es défiguré : ton statut social devient « craint ».", social: "Craint (défiguré)" } : x <= 6 ? { text: `${d(10, r)} mois de convalescence.` } : x <= 8 ? { text: `${d(10, r)} mois de souvenirs perdus.` } : { text: "D’horribles cauchemars, 7 nuits sur 10." }; }],
  ["Séquelles", (r) => { const x = d(10, r); return x <= 3 ? { text: "Un poison t’a coûté 5 PS, pour toujours.", effects: [{ target: "hp", value: -5 }] } : x <= 7 ? { text: "Crises d’angoisse : sauvegarde d’Étourdissement tous les 5 rounds en cas de stress." } : { text: "Une psychose. Tu entends des voix, et le MJ les interprète." }; }],
  ["Maudit", () => ({ text: "Une malédiction pèse sur toi. Les détails se règlent avec le MJ (p. 230)." })]
];
const ROMANCE = [
  ["Un amour heureux", () => ({ text: "Vous êtes heureux ensemble, et cela dure." })],
  ["Une tragédie", (r) => ({ text: pick(TRAGEDY, r) })],
  ["Un amour compliqué", (r) => ({ text: pick(PROBLEM, r) })],
  ["Débauche", () => ({ text: "Des nuits sans lendemain et des matins sans souvenir." })]
];
const ally = (r, witcher = false) => {
  const i = d(10, r) - 1, x = d(10, r), g = witcher ? (d(10, r) <= 5 ? 0 : 1) : (d(10, r) % 2 ? 0 : 1);
  const close = witcher ? (x <= 6 ? "connaissance" : x <= 9 ? "amitié" : "liés par un serment") : CLOSE[x - 1];
  let text = `${cap(POSITION[i][g])} : ${pick(MET, r)}. Lien : ${close}.`;
  if (witcher) { if (d(100, r) <= 30) { const m = d(10, r); text += ` Mort depuis, ${m <= 3 ? "tué par des bandits" : m <= 6 ? "tué par un monstre" : m <= 9 ? "victime de la guerre" : "paisiblement"}.`; } }
  else { const w = d(10, r); text += ` Aujourd’hui : ${w <= 3 ? "les Royaumes du Nord" : w <= 6 ? "Nilfgaard" : w <= 9 ? "les terres anciennes" : "au-delà des frontières"}.`; }
  return { text };
};
const cap = s => s[0].toUpperCase() + s.slice(1);
const enemy = r => { const p = d(10, r), g = d(10, r) % 2 ? 0 : 1; return { text: `${cap(pick(ENEMY, r)[g])}. Cause : ${pick(CAUSE, r)} (${d(10, r) % 2 ? "le tort vient de toi" : "la victime, c’est toi"}). Puissance ${p}, pouvoir : ${pick(POWER, r)}. ${cap(pick(ESCAL, r))}.` }; };

const BENEFIT = [
  ["Droit de surprise", (r) => ({ text: `Tu l’as invoqué et obtenu : ${pick(["un nourrisson", "un chien", "un cheval", "une charrue neuve", "un chat", "un tonneau de bière", "un bijou", "une arme valant jusqu’à 500 couronnes", "un bœuf", "une mule"], r)}.` })],
  ["Une romance", (r) => { const x = d(10, r); return { text: `Quelqu’un a vu plus loin que tes mutations : ${x <= 6 ? "quelques semaines" : x <= 8 ? "quelques mois" : "et cela dure encore, par intermittence"}.` }; }],
  ["Belle aubaine", (r) => { const c = d(10, r) * 100; return { text: `Tu as mis ${c} couronnes de côté.`, money: c }; }],
  ["Un noble te doit une faveur", () => ({ text: "1 faveur raisonnable à réclamer.", contacts: "1 faveur d’un noble" })],
  ["Secrets de sorceleur", () => ({ text: "Un autre sorceleur t’a transmis un schéma perdu.", witcherDiagrams: 1 })],
  ["Adoubé pour bravoure", () => ({ text: "+1 de Réputation dans un royaume de ton choix.", rep: 1 })],
  ["Compagnon de bandits", () => ({ text: "Une fois par mois, une bande peut te rendre service.", contacts: "1 faveur par mois d’une bande" })],
  ["Exploration d’une ruine", (r) => { const x = d(10, r), [label, name] = x <= 2 ? ["une amélioration elfique", null] : x <= 4 ? ["un messer elfique", "Elven Messer"] : x <= 6 ? ["une amélioration naine", null] : x <= 8 ? ["une arbalète de poing gnome", "Gnomish Hand Crossbow"] : ["un manteau nain", "Dwarven Cloak"]; return { text: `Tu en as rapporté ${label}.`, find: { label: cap(label.replace(/^une? /, "")), names: name ? [name] : [], qty: 1 } }; }],
  ["Un mage te doit une faveur", () => ({ text: "1 faveur raisonnable à réclamer.", contacts: "1 faveur d’un mage" })],
  ["Un professeur", () => ({ text: "Un mentor t’a formé : +1 dans une compétence d’INT, ou +2 si tu débutes.", learn: "int" })]
];
const PREY = ["un spectre", "un maudit", "un hybride", "un insectoïde", "un élémentaire", "une relique", "un ogroïde", "un draconide", "un nécrophage", "un vampire"];
const PLACE = ["dans une forêt", "dans un bâtiment", "dans une ruine", "sur la côte", "en montagne", "en ville", "dans un cimetière", "dans un hameau", "au bord d’une rivière", "dans une grotte"];
const hunt = r => { const e = d(10, r), t = d(10, r); return { text: `${cap(pick(PREY, r))}, ${pick(PLACE, r)}. ${e <= 2 ? "Payé, puis reparti." : e <= 4 ? "L’employeur a refusé de payer." : e <= 6 ? "Payé en nature." : e <= 8 ? "Un combat particulièrement dur." : "Un combat étonnamment facile."}${t <= 4 ? ` Mais ${pick(TWIST, r)}.` : ""} +2 aux jets de Formation de sorceleur sur ce monstre.` }; };
const wenemy = r => { const t = list => list[Math.ceil(d(10, r) / 2) - 1], dead = d(100, r) <= 30, m = d(10, r); return { text: `${t(["Un noble", "Une mercenaire", "Un soldat", "Une marchande", "Un criminel"])}. Cause : ${t(["on t’a calomnié", "tu as déjoué ses plans", "on t’a trahi", "tu as tué un de ses proches", "on t’a escroqué"])}. Pouvoir : ${t(["social", "le savoir", "physique", "ses sbires", "magique"])}. ${dead ? `Mort depuis : ${m <= 3 ? "victime de la guerre" : m <= 6 ? "tué de ta main" : m <= 9 ? "tué par un monstre" : "paisiblement"}` : cap(t(["presque oublié", "un coup dans le dos se prépare", "violence ouverte", "traque pour se venger", "veut du sang"]))}.` }; };
const DANGER_EVENTS = [
  ["Endetté", MISFORTUNE[0][1]], ["Un monstre conscient t’a échappé", () => ({ text: "Il est libre et pourrait revenir." })], ["Dépendance", MISFORTUNE[2][1]], ["Emprisonné", (r) => ({ text: `${d(10, r)} an(s) derrière les barreaux.` })],
  ["Fausse accusation", MISFORTUNE[4][1]], ["Trahi", MISFORTUNE[6][1]], ["Un proche tué", (r) => { const x = d(10, r); return { text: x <= 3 ? "Tué par un monstre." : x <= 6 ? "Exécuté." : x <= 8 ? "Assassiné." : "Empoisonné." }; }],
  ["Hors-la-loi", () => ({ text: "La garde d’un royaume te recherche." })], ["Manipulé", () => ({ text: "On t’a fait rompre ta neutralité, et cela se sait." })], ["Maudit", MISFORTUNE[9][1]]
];
const WOUNDS = [
  ["Genou raide", { text: "−1 en Vitesse.", effects: [{ stat: "spd", value: -1 }] }], ["Œil abîmé", { text: "−1 en Vigilance à la vue." }], ["Bras raide", { text: "−1 en mêlée avec ce bras." }], ["Doigts abîmés", { text: "Aucun signe possible avec cette main." }],
  ["Pointe de flèche", { text: "−1 en Physique.", effects: [{ skill: "physique", value: -1 }] }], ["Souffle court", { text: "−5 d’Endurance.", effects: [{ target: "sta", value: -5 }] }], ["Grande cicatrice", { text: "−2 en Charisme et en Séduction.", effects: [{ skill: "charisma", value: -2 }, { skill: "seduction", value: -2 }] }],
  ["Nez abîmé", { text: "−2 pour pister à l’odorat." }], ["Séquelles de venin", { text: "−5 PS.", effects: [{ target: "hp", value: -5 }] }], ["Oreille abîmée", { text: "−1 en Vigilance à l’ouïe." }]
];

const table = (prefix, group, list) => list.map(([label], i) => ({ code: `${prefix}${i + 1}`, label, group }));
export const EVENT_CHOICES = [
  ...table("f", "Fortune", FORTUNE), ...table("m", "Infortune", MISFORTUNE),
  { code: "ally", label: "Un allié", group: "Rencontres" }, { code: "enemy", label: "Un ennemi", group: "Rencontres" }, ...table("r", "Amour", ROMANCE)
];
export const WITCHER_CHOICES = [{ code: "nothing", label: "Rien de notable", group: "Décennie" }, ...table("b", "Avantage", BENEFIT), { code: "wally", label: "Un allié", group: "Rencontres" }, { code: "hunt", label: "Une chasse", group: "Rencontres" }];
export const DANGER_CHOICES = [{ code: "none", label: "Aucun danger", group: "Danger" }, ...table("e", "Événement", DANGER_EVENTS), ...table("w", "Blessure", WOUNDS), { code: "wenemy", label: "Un ennemi", group: "Ennemi" }];
const BOOKS = { f: FORTUNE, m: MISFORTUNE, r: ROMANCE, b: BENEFIT, e: DANGER_EVENTS };

export function makeEvent(state, code, rng = Math.random) {
  if (code === "nothing" || code === "none") return { code, title: "Rien de notable", text: "" };
  if (code === "ally" || code === "wally") return { code, title: "Un allié", ...ally(rng, code === "wally") };
  if (code === "enemy") return { code, title: "Un ennemi", ...enemy(rng) };
  if (code === "wenemy") return { code, title: "Un ennemi", ...wenemy(rng) };
  if (code === "hunt") return { code, title: "Une chasse", ...hunt(rng) };
  const n = Number(code.slice(1)) - 1;
  if (code[0] === "w") return { code, title: WOUNDS[n][0], ...structuredClone(WOUNDS[n][1]) };
  const [title, make] = BOOKS[code[0]][n], ev = { code, title, ...make(rng) };
  if (ev.learn) {
    const pool = ev.learn === "int" ? INT_SKILLS : COMBAT_SKILLS, known = packageSkills(state).filter(k => pool.includes(k));
    ev.skill = pick(known.length ? known : pool.filter(k => SKILLS[k][1] === 1), rng);
  }
  return ev;
}
function rollGeneralCode(rng) {
  const x = d(10, rng);
  if (x <= 4) { const n = d(10, rng); return (d(10, rng) % 2 ? "m" : "f") + n; }
  if (x <= 7) return d(10, rng) % 2 ? "enemy" : "ally";
  const y = d(10, rng);
  return y === 1 ? "r1" : y <= 4 ? "r2" : y <= 6 ? "r3" : "r4";
}
const RISK = [{ p: 10, b: 1, a: 2, h: 3 }, { p: 25, b: 1, a: 2, h: 5 }, { p: 50, b: 2, a: 7, h: 8 }, { p: 75, b: 5, a: 7, h: 9 }];
function rollDanger(risk, rng) {
  if (d(100, rng) > RISK[risk].p) return "none";
  const x = d(10, rng);
  return x <= 3 ? `e${d(10, rng)}` : x <= 6 ? `w${d(10, rng)}` : "wenemy";
}
function rollOutcome(risk, rng) {
  const x = d(10, rng), t = RISK[risk];
  return x <= t.b ? `b${d(10, rng)}` : x <= t.a ? "wally" : x <= t.h ? "hunt" : "nothing";
}

/** Nombre de décennies à jouer : 1 par tranche de 10 ans, à partir de 30 ans pour un sorceleur. */
export const decadeCount = state => RACES[state.race]?.lifeEvents?.(state) ?? Math.max(0, Math.min(30, Math.floor((Number(state.age) || 0) / 10) - (isWitcher(state) ? 2 : 0)));

export function rollDecade(state, i, rng = Math.random) {
  const w = isWitcher(state), decade = RACES[state.race]?.eventAge?.(state, i) ?? (i + (w ? 3 : 1)) * 10, risk = state.life.sel.risk ?? 1;
  state.life.events[i] = w
    ? { decade, main: makeEvent(state, rollOutcome(risk, rng), rng), danger: makeEvent(state, rollDanger(risk, rng), rng) }
    : { decade, main: makeEvent(state, rollGeneralCode(rng), rng) };
}

/** Complète ce qui manque sans toucher aux choix déjà faits. */
export function completeLife(state, rng = Math.random) {
  const life = state.life;
  life.sel ??= {}; life.events ??= [];
  for (const t of lifeTables(state)) if (!(life.sel[t.key] >= 0 && life.sel[t.key] < t.options.length)) rollRow(state, t.key, rng);
  const n = decadeCount(state), w = isWitcher(state);
  life.events = life.events.filter(e => !!e?.danger === w).slice(0, n);
  for (let i = life.events.length; i < n; i++) rollDecade(state, i, rng);
  refreshLife(state);
}

/** Recalcule les conséquences chiffrées du parcours. */
export function refreshLife(state) {
  const life = state.life, out = { effects: [], gear: [], contacts: [], finds: [], rep: [], money: 0, debt: 0, diagrams: 0, witcherDiagrams: 0, social: [] };
  const has = k => (state.ranks?.[k] ?? 0) + (state.pickup?.[k] ?? 0) > 0 || packageSkills(state).includes(k);
  const absorb = (src, label) => {
    for (const e of src.effects ?? []) out.effects.push({ ...e, label });
    if (src.learn && src.skill) out.effects.push({ skill: src.skill, value: has(src.skill) ? 1 : 2, label });
    if (src.rep) out.rep.push({ name: label, value: src.rep });
    for (const g of src.gear ?? []) out.gear.push(g);
    if (src.contacts) out.contacts.push(src.contacts);
    if (src.find) out.finds.push(src.find);
    if (src.social) out.social.push(src.social);
    out.money += src.money ?? 0; out.debt += src.debt ?? 0; out.diagrams += src.diagrams ?? 0; out.witcherDiagrams += src.witcherDiagrams ?? 0;
  };
  if (life.on) {
    for (const t of lifeTables(state)) { const opt = t.options[life.sel?.[t.key]]; if (opt) absorb(opt, opt.label); }
    for (const e of life.events ?? []) { absorb(e.main, e.main.title); if (e.danger) absorb(e.danger, e.danger.title); }
  }
  Object.assign(life, out);
  return life;
}
export const lifeChoice = (state, key) => { const t = lifeTables(state).find(x => x.key === key); return t?.options[state.life?.sel?.[key]] ?? null; };
export const skillBonus = (state, key) => (state.life?.on ? state.life.effects ?? [] : []).filter(e => e.skill === key).reduce((s, e) => s + e.value, 0);
export const definingBonus = state => (state.life?.on ? state.life.effects ?? [] : []).filter(e => e.def).reduce((s, e) => s + e.value, 0);
