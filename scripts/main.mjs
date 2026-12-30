import { MODULE_ID, SYSTEM_ID } from "./data.mjs";

const SOCKET = `module.${MODULE_ID}`;
const pending = new Map();

/** Remplit PS, END et Focus une fois les maximums calculés par le système. */
async function finish(actor) {
  const ds = actor.system.derivedStats;
  await actor.update({
    "system.derivedStats.hp.value": ds.hp.max, "system.derivedStats.sta.value": ds.sta.max, "system.derivedStats.focus.value": ds.focus.max,
    "system.stats.luck.value": actor.system.stats.luck.max
  });
  return actor;
}
const canCreate = () => game.user.isGM || game.user.can("ACTOR_CREATE");
const canAsk = () => game.settings.get(MODULE_ID, "playersCreate");

async function createActor(data, { assign = false } = {}) {
  let actor;
  if (canCreate()) actor = await finish(await Actor.implementation.create(data));
  else {
    if (!canAsk()) throw new Error("le MJ n’autorise pas la création par les joueurs.");
    if (!game.users.activeGM) throw new Error("un MJ doit être connecté.");
    const id = foundry.utils.randomID();
    const answer = new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(new Error("le MJ n’a pas répondu.")); }, 20000);
      pending.set(id, message => { clearTimeout(timer); message.error ? reject(new Error(message.error)) : resolve(message.actorId); });
    });
    game.socket.emit(SOCKET, { type: "create", id, userId: game.user.id, data });
    const actorId = await answer;
    for (let i = 0; i < 40 && !(actor = game.actors.get(actorId)); i++) await new Promise(r => setTimeout(r, 100));
    if (!actor) throw new Error("la fiche existe, mais elle n’est pas encore arrivée. Recharge la page.");
  }
  if (assign && actor.isOwner) await game.user.update({ character: actor.id });
  return actor;
}

async function onSocket(message) {
  if (message.type === "created") {
    if (message.userId !== game.user.id) return;
    pending.get(message.id)?.(message); pending.delete(message.id);
    return;
  }
  if (message.type !== "create" || game.users.activeGM?.id !== game.user.id) return;
  const reply = { type: "created", id: message.id, userId: message.userId };
  try {
    const user = game.users.get(message.userId);
    if (!user || !canAsk()) throw new Error("le MJ n’autorise pas la création par les joueurs.");
    /* On ne reprend que ce qu'une fiche de personnage contient, et on fixe nous-mêmes les droits. */
    const { name, img, system, items, prototypeToken, flags } = message.data;
    const actor = await finish(await Actor.implementation.create({ name, img, system, items, prototypeToken, flags: { [MODULE_ID]: flags?.[MODULE_ID] ?? {} }, type: "character", ownership: { default: 0, [user.id]: 3 } }));
    reply.actorId = actor.id;
    ui.notifications.info(`${user.name} a créé ${actor.name}.`);
  } catch (error) { console.error(MODULE_ID, error); reply.error = error.message; }
  game.socket.emit(SOCKET, reply);
}

async function open() {
  if (!canCreate() && !canAsk()) return ui.notifications.warn("Le MJ n’autorise pas la création de personnages par les joueurs.");
  const { CharacterCreator } = await import("./app.mjs");
  const existing = foundry.applications.instances.get("dmc-creator");
  if (existing) { existing.bringToFront(); return existing; }
  return new CharacterCreator().render({ force: true });
}

function addButton(_app, element) {
  if (!canCreate() && !canAsk()) return;
  const header = element.querySelector(".directory-header .header-actions") ?? element.querySelector(".directory-header");
  if (!header || element.querySelector(".dmc-open")) return;
  const button = document.createElement("button");
  button.type = "button"; button.className = "dmc-open";
  button.innerHTML = '<i class="fa-solid fa-dice" inert></i><span>Créer un personnage</span>';
  button.addEventListener("click", open);
  header.append(button);
}

Hooks.once("init", () => {
  if (game.system.id !== SYSTEM_ID) return;
  const setting = (key, name, hint, value) => game.settings.register(MODULE_ID, key, { name, hint, scope: "world", config: true, type: Boolean, default: value, onChange: () => ui.actors?.render() });
  setting("supplements", "Contenu des suppléments", "Ajoute l’Halfelin, le Noble, le Druide et la Sorcière (création maison), ainsi que les races et professions d’autres modules, aux choix et aux tirages.", true);
  setting("difficultDouble", "Compétences difficiles à 2 points par rang", "Règle du livre, p. 49. Désactive-la si ta table les compte à 1 point à la création.", true);
  setting("playersCreate", "Les joueurs peuvent créer leur personnage", "Même sans la permission de créer des acteurs. Un MJ doit être connecté.", true);
  game.modules.get(MODULE_ID).api = { open, createActor };
  Hooks.on("renderActorDirectory", addButton);
});
Hooks.once("ready", () => { if (game.system.id === SYSTEM_ID) game.socket.on(SOCKET, onSocket); });
