// Mixing rules for a standard (non-seeded) save.
// Prices, ranks and transformations: Schedule 1 wiki, "Ingredients" and "Effects" pages.

export const EFFECTS = {
  "Anti-Gravity": 0.54,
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
  "Long Faced": 0.52,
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
  "Banana": { price: 2, rank: "Street Rat I", effect: "Gingeritis", turns: {"Calming":"Sneaky","Cyclopean":"Energizing","Disorienting":"Focused","Energizing":"Thought-Provoking","Focused":"Seizure-Inducing","Long Faced":"Refreshing","Paranoia":"Jennerising","Smelly":"Anti-Gravity","Toxic":"Smelly"} },
  "Paracetamol": { price: 3, rank: "Street Rat I", effect: "Sneaky", turns: {"Calming":"Slippery","Electrifying":"Athletic","Energizing":"Paranoia","Focused":"Gingeritis","Foggy":"Calming","Glowing":"Toxic","Munchies":"Anti-Gravity","Paranoia":"Balding","Spicy":"Bright-Eyed","Toxic":"Tropic Thunder"} },
  "Donut": { price: 3, rank: "Street Rat I", effect: "Calorie-Dense", turns: {"Anti-Gravity":"Slippery","Balding":"Sneaky","Calorie-Dense":"Explosive","Focused":"Euphoric","Jennerising":"Gingeritis","Munchies":"Calming","Shrinking":"Energizing"} },
  "Viagor": { price: 4, rank: "Hoodlum II", effect: "Tropic Thunder", turns: {"Athletic":"Sneaky","Disorienting":"Toxic","Euphoric":"Bright-Eyed","Laxative":"Calming","Shrinking":"Gingeritis"} },
  "Mouth Wash": { price: 4, rank: "Hoodlum III", effect: "Balding", turns: {"Calming":"Anti-Gravity","Calorie-Dense":"Sneaky","Explosive":"Sedating","Focused":"Jennerising"} },
  "Flu Medicine": { price: 5, rank: "Hoodlum IV", effect: "Sedating", turns: {"Athletic":"Munchies","Calming":"Bright-Eyed","Cyclopean":"Foggy","Electrifying":"Refreshing","Euphoric":"Toxic","Focused":"Calming","Laxative":"Euphoric","Munchies":"Slippery","Shrinking":"Paranoia","Thought-Provoking":"Gingeritis"} },
  "Gasoline": { price: 5, rank: "Hoodlum V", effect: "Toxic", turns: {"Disorienting":"Glowing","Electrifying":"Disorienting","Energizing":"Euphoric","Euphoric":"Spicy","Gingeritis":"Smelly","Jennerising":"Sneaky","Laxative":"Foggy","Munchies":"Sedating","Paranoia":"Calming","Shrinking":"Focused","Sneaky":"Tropic Thunder"} },
  "Energy Drink": { price: 6, rank: "Peddler I", effect: "Athletic", turns: {"Disorienting":"Electrifying","Euphoric":"Energizing","Focused":"Shrinking","Foggy":"Laxative","Glowing":"Disorienting","Schizophrenic":"Balding","Sedating":"Munchies","Spicy":"Euphoric","Tropic Thunder":"Sneaky"} },
  "Motor Oil": { price: 6, rank: "Peddler II", effect: "Slippery", turns: {"Energizing":"Munchies","Euphoric":"Sedating","Foggy":"Toxic","Munchies":"Schizophrenic","Paranoia":"Anti-Gravity"} },
  "Mega Bean": { price: 7, rank: "Peddler III", effect: "Foggy", turns: {"Athletic":"Laxative","Calming":"Glowing","Energizing":"Cyclopean","Focused":"Disorienting","Jennerising":"Paranoia","Seizure-Inducing":"Focused","Shrinking":"Electrifying","Slippery":"Toxic","Sneaky":"Calming","Thought-Provoking":"Energizing"} },
  "Chili": { price: 7, rank: "Peddler IV", effect: "Spicy", turns: {"Anti-Gravity":"Tropic Thunder","Athletic":"Euphoric","Laxative":"Long Faced","Munchies":"Toxic","Shrinking":"Refreshing","Sneaky":"Bright-Eyed"} },
  "Battery": { price: 8, rank: "Peddler V", effect: "Bright-Eyed", turns: {"Cyclopean":"Glowing","Electrifying":"Euphoric","Euphoric":"Zombifying","Laxative":"Calorie-Dense","Munchies":"Tropic Thunder","Shrinking":"Munchies"} },
  "Iodine": { price: 8, rank: "Hustler I", effect: "Jennerising", turns: {"Calming":"Balding","Calorie-Dense":"Gingeritis","Euphoric":"Seizure-Inducing","Foggy":"Paranoia","Refreshing":"Thought-Provoking","Toxic":"Sneaky"} },
  "Addy": { price: 9, rank: "Hustler II", effect: "Thought-Provoking", turns: {"Explosive":"Euphoric","Foggy":"Energizing","Glowing":"Refreshing","Long Faced":"Electrifying","Sedating":"Gingeritis"} },
  "Horse Semen": { price: 9, rank: "Hustler III", effect: "Long Faced", turns: {"Anti-Gravity":"Calming","Gingeritis":"Refreshing","Seizure-Inducing":"Energizing","Thought-Provoking":"Electrifying"} },
};

// Sell price before mixing, and the effect the plain product already has.
export const BASES = {
  weed: { name: "Granddaddy Purple", price: 35, effects: ["Sedating"] },
  meth: { name: "Meth", price: 70, effects: [] },
  shroom: { name: "Shrooms", price: 65, effects: [] },
  coke: { name: "Cocaine", price: 150, effects: [] },
};
export const MAX_EFFECTS = 8;

// One mixing step: existing effects react first, then the ingredient adds its own.
export function step(effects, ingredient) {
  const { effect, turns } = INGREDIENTS[ingredient];
  const list = [...effects];
  for (const old of effects) {
    const next = turns[old];
    if (next && !list.includes(next)) list[list.indexOf(old)] = next;
  }
  if (!list.includes(effect) && list.length < MAX_EFFECTS) list.push(effect);
  return list;
}

export const priceOf = (base, effects) =>
  Math.round(BASES[base].price * (1 + effects.reduce((a, e) => a + EFFECTS[e], 0)));

export function mix(base, recipe) {
  let effects = [...BASES[base].effects];
  const steps = recipe.map((ingredient) => {
    effects = step(effects, ingredient);
    return { ingredient, effects, price: priceOf(base, effects) };
  });
  const cost = recipe.reduce((a, i) => a + INGREDIENTS[i].price, 0);
  return { effects, price: priceOf(base, effects), cost, steps, plain: priceOf(base, BASES[base].effects) };
}
