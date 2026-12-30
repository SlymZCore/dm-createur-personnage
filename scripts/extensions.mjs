/* Races et professions apportées par d'autres modules.
 * Un module actif déclare dans son module.json :
 *   "flags": { "dm-createur-personnage": { "extension": "scripts/mon-extension.mjs" } }
 * Ce fichier exporte `register({ RACES, PROFESSIONS, d, pick })`, qui ajoute ses entrées et
 * renvoie la liste des objets (race, profession) à utiliser si le monde n'en contient pas. */
import { MODULE_ID, RACES, PROFESSIONS } from "./data.mjs";
import { d, pick } from "./rules.mjs";

export async function loadExtensions() {
  const items = [];
  for (const m of game.modules) {
    const path = m.active && m.flags?.[MODULE_ID]?.extension;
    if (!path) continue;
    try { items.push(...await (await import(foundry.utils.getRoute(`modules/${m.id}/${path}`))).register({ RACES, PROFESSIONS, d, pick }) ?? []); }
    catch (error) { console.error(`${MODULE_ID} | extension ignorée : ${m.id}`, error); }
  }
  return items;
}
