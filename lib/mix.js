// Mixing rules for a standard (non-seeded) save.
// Prices, ranks and transformations: Schedule 1 wiki, "Ingredients" and "Effects" pages, checked against the game's own files (0.4.9).

// Keep these in this order. It's the order the game keeps effects in, and they react in it.
export const EFFECTS = {
  "Anti-gravity": 0.54,
  "Athletic": 0.32,
  "Balding": 0.3,
  "Bright-Eyed": 0.4,
  "Calming": 0.1,
  "Calorie-Dense": 0.28,
  "Cyclopean": 0.56,
  "Disorienting": 0,
  "Electrifying": 0.5,
  "Energizing": 0.22,
  "Euphoric": 0.18,
  "Explosive": 0,
  "Focused": 0.16,
  "Foggy": 0.36,
  "Gingeritis": 0.2,
  "Glowing": 0.48,
  "Jennerising": 0.42,
  "Laxative": 0,
  "Lethal": 0,
  "Giraffying": 0.52,
  "Munchies": 0.12,
  "Paranoia": 0,
  "Refreshing": 0.14,
  "Schizophrenic": 0,
  "Sedating": 0.26,
  "Seizure-Inducing": 0,
  "Shrinking": 0.6,
  "Slippery": 0.34,
  "Smelly": 0,
  "Sneaky": 0.24,
  "Spicy": 0.38,
  "Thought-Provoking": 0.44,
  "Toxic": 0,
  "Tropic Thunder": 0.46,
  "Zombifying": 0.58,
};

export const INGREDIENTS = {
  "Cuke": { price: 2, rank: "Street Rat I", effect: "Energizing", turns: {"Euphoric":"Laxative","Foggy":"Cyclopean","Gingeritis":"Thought-Provoking","Munchies":"Athletic","Slippery":"Munchies","Sneaky":"Paranoia","Toxic":"Euphoric"} },
  "Banana": { price: 2, rank: "Street Rat I", effect: "Gingeritis", turns: {"Calming":"Sneaky","Cyclopean":"Energizing","Disorienting":"Focused","Energizing":"Thought-Provoking","Focused":"Seizure-Inducing","Giraffying":"Refreshing","Paranoia":"Jennerising","Smelly":"Anti-gravity","Toxic":"Smelly"} },
  "Paracetamol": { price: 3, rank: "Street Rat I", effect: "Sneaky", turns: {"Calming":"Slippery","Electrifying":"Athletic","Energizing":"Paranoia","Focused":"Gingeritis","Foggy":"Calming","Glowing":"Toxic","Munchies":"Anti-gravity","Paranoia":"Balding","Spicy":"Bright-Eyed","Toxic":"Tropic Thunder"} },
  "Donut": { price: 3, rank: "Street Rat I", effect: "Calorie-Dense", turns: {"Anti-gravity":"Slippery","Balding":"Sneaky","Calorie-Dense":"Explosive","Focused":"Euphoric","Jennerising":"Gingeritis","Munchies":"Calming","Shrinking":"Energizing"} },
  "Viagor": { price: 4, rank: "Hoodlum II", effect: "Tropic Thunder", turns: {"Athletic":"Sneaky","Disorienting":"Toxic","Euphoric":"Bright-Eyed","Laxative":"Calming","Shrinking":"Gingeritis"} },
  "Mouth Wash": { price: 4, rank: "Hoodlum III", effect: "Balding", turns: {"Calming":"Anti-gravity","Calorie-Dense":"Sneaky","Explosive":"Sedating","Focused":"Jennerising"} },
  "Flu Medicine": { price: 5, rank: "Hoodlum IV", effect: "Sedating", turns: {"Athletic":"Munchies","Calming":"Bright-Eyed","Cyclopean":"Foggy","Electrifying":"Refreshing","Euphoric":"Toxic","Focused":"Calming","Laxative":"Euphoric","Munchies":"Slippery","Shrinking":"Paranoia","Thought-Provoking":"Gingeritis"} },
  "Gasoline": { price: 5, rank: "Hoodlum V", effect: "Toxic", turns: {"Disorienting":"Glowing","Electrifying":"Disorienting","Energizing":"Euphoric","Euphoric":"Spicy","Gingeritis":"Smelly","Jennerising":"Sneaky","Laxative":"Foggy","Munchies":"Sedating","Paranoia":"Calming","Shrinking":"Focused","Sneaky":"Tropic Thunder"} },
  "Energy Drink": { price: 6, rank: "Peddler I", effect: "Athletic", turns: {"Disorienting":"Electrifying","Euphoric":"Energizing","Focused":"Shrinking","Foggy":"Laxative","Glowing":"Disorienting","Schizophrenic":"Balding","Sedating":"Munchies","Spicy":"Euphoric","Tropic Thunder":"Sneaky"} },
  "Motor Oil": { price: 6, rank: "Peddler II", effect: "Slippery", turns: {"Energizing":"Munchies","Euphoric":"Sedating","Foggy":"Toxic","Munchies":"Schizophrenic","Paranoia":"Anti-gravity"} },
  "Mega Bean": { price: 7, rank: "Peddler III", effect: "Foggy", turns: {"Athletic":"Laxative","Calming":"Glowing","Energizing":"Cyclopean","Focused":"Disorienting","Jennerising":"Paranoia","Seizure-Inducing":"Focused","Shrinking":"Electrifying","Slippery":"Toxic","Sneaky":"Calming","Thought-Provoking":"Energizing"} },
  "Chili": { price: 7, rank: "Peddler IV", effect: "Spicy", turns: {"Anti-gravity":"Tropic Thunder","Athletic":"Euphoric","Laxative":"Giraffying","Munchies":"Toxic","Shrinking":"Refreshing","Sneaky":"Bright-Eyed"} },
  "Battery": { price: 8, rank: "Peddler V", effect: "Bright-Eyed", turns: {"Cyclopean":"Glowing","Electrifying":"Euphoric","Euphoric":"Zombifying","Laxative":"Calorie-Dense","Munchies":"Tropic Thunder","Shrinking":"Munchies"} },
  "Iodine": { price: 8, rank: "Hustler I", effect: "Jennerising", turns: {"Calming":"Balding","Calorie-Dense":"Gingeritis","Euphoric":"Seizure-Inducing","Foggy":"Paranoia","Refreshing":"Thought-Provoking","Toxic":"Sneaky"} },
  "Addy": { price: 9, rank: "Hustler II", effect: "Thought-Provoking", turns: {"Explosive":"Euphoric","Foggy":"Energizing","Glowing":"Refreshing","Giraffying":"Electrifying","Sedating":"Gingeritis"} },
  "Horse Semen": { price: 9, rank: "Hustler III", effect: "Giraffying", turns: {"Anti-gravity":"Calming","Gingeritis":"Refreshing","Seizure-Inducing":"Energizing","Thought-Provoking":"Electrifying"} },
};

// Sell price before mixing, and the effect the plain product already has.
export const BASES = {
  weed: { name: "Granddaddy Purple", price: 35, effects: ["Sedating"] },
  meth: { name: "Meth", price: 70, effects: [] },
  shroom: { name: "Shrooms", price: 65, effects: [] },
  coke: { name: "Cocaine", price: 150, effects: [] },
};
// Every strain grows the same and starts at the same price. Only the first effect differs, and so what the best mix is.
export const STRAINS = {
  "Granddaddy Purple": { effect: "Sedating", price: 45, rank: "Hoodlum IV" },
  "Green Crack": { effect: "Energizing", price: 40, rank: "Hoodlum II" },
  "Sour Diesel": { effect: "Refreshing", price: 35, rank: "Street Rat IV" },
  "OG Kush": { effect: "Calming", price: 30, rank: "Street Rat I" },
};
export const MAX_EFFECTS = 8;

const ORDER = Object.keys(EFFECTS);
// One mixing step: existing effects react first, one after the other, then the ingredient adds its own.
// A change that would give an effect twice is skipped. Afterwards the game puts the list back in its own order.
export function step(effects, ingredient) {
  const { effect, turns } = INGREDIENTS[ingredient];
  const list = [...effects];
  for (const old of effects) {
    const next = turns[old];
    if (next && !list.includes(next)) list[list.indexOf(old)] = next;
  }
  if (!list.includes(effect) && list.length < MAX_EFFECTS) list.push(effect);
  return list.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
}

// The game adds in 32-bit numbers and rounds an exact half to the even dollar.
export function priceOf(base, effects) {
  const f = Math.fround, start = BASES[base].price, sum = effects.reduce((a, e) => f(f(start * f(EFFECTS[e])) + a), start), low = Math.floor(sum), rest = sum - low;
  return rest > 0.5 || (rest === 0.5 && low % 2) ? low + 1 : low;
}

export function mix(base, recipe, strain) {
  const start = base === "weed" && strain ? [STRAINS[strain].effect] : BASES[base].effects;
  let effects = start;
  const steps = recipe.map((ingredient) => {
    effects = step(effects, ingredient);
    return { ingredient, effects, price: priceOf(base, effects) };
  });
  const cost = recipe.reduce((a, i) => a + INGREDIENTS[i].price, 0);
  return { effects, price: priceOf(base, effects), cost, steps, plain: priceOf(base, start) };
}
// The strain every weed setup grows.
export const HOME_GROWN = "Granddaddy Purple";
