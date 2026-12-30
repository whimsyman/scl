// Stations, prices, unlock ranks and worker rules.
// Prices, ranks and footprints: schedule1.app layout builder (game 0.4.9) and the Schedule 1 wiki.

export const RANKS = ["Street Rat", "Hoodlum", "Peddler", "Hustler", "Bagman", "Enforcer"];
export const rankValue = (r) => {
  const [, title, tier] = r.match(/^(.*) (I|II|III|IV|V)$/);
  return RANKS.indexOf(title) * 5 + ["I", "II", "III", "IV", "V"].indexOf(tier);
};

// w is the front edge, d the depth.
export const ITEMS = {
  pot: { name: "Moisture-Preserving Pot", w: 2, d: 2, price: 50, rank: "Street Rat IV", group: "grow" },
  air: { name: "Air Pot", w: 2, d: 2, price: 120, rank: "Peddler III", group: "grow" },
  bed: { name: "Mushroom Bed", w: 2, d: 2, price: 200, rank: "Hustler I", group: "grow" },
  spawn: { name: "Mushroom Spawn Station", w: 4, d: 2, price: 1500, rank: "Hustler I", group: "grow" },
  dry: { name: "Drying Rack", w: 3, d: 2, price: 250, rank: "Hustler III", group: "dry" },
  heat: { name: "AC Unit (Heat)", w: 2, d: 2, price: 1800, rank: "Hustler I", group: "heat" },
  cool: { name: "AC Unit (Cool)", w: 2, d: 2, price: 1800, rank: "Hustler I", group: "cool" },
  chem: { name: "Chemistry Station", w: 4, d: 2, price: 1000, rank: "Peddler I", group: "cook" },
  oven: { name: "Lab Oven", w: 4, d: 2, price: 1000, rank: "Hoodlum V", group: "cook" },
  cauldron: { name: "Cauldron", w: 4, d: 4, price: 3000, rank: "Enforcer I", group: "cook" },
  mixer: { name: "Mixing Station Mk2", w: 4, d: 2, price: 2000, rank: "Peddler II", group: "mix" },
  pack: { name: "Packaging Station Mk II", w: 4, d: 2, price: 750, rank: "Hoodlum V", group: "pack" },
  press: { name: "Brick Press", w: 2, d: 2, price: 800, rank: "Bagman V", group: "pack" },
  rack: { name: "Large Storage Rack", w: 4, d: 1, price: 60, rank: "Street Rat I", group: "store", slots: 8 },
  mrack: { name: "Medium Storage Rack", w: 3, d: 1, price: 45, rank: "Street Rat I", group: "store", slots: 6 },
  srack: { name: "Small Storage Rack", w: 2, d: 1, price: 30, rank: "Street Rat I", group: "store", slots: 4 },
  closet: { name: "Huge Storage Closet", w: 4, d: 2, price: 500, rank: "Bagman I", group: "store", slots: 16 },
  trash: { name: "Trash Can", w: 2, d: 2, price: 25, rank: "Street Rat I", group: "trash" },
  locker: { name: "Locker", w: 3, d: 1, price: 150, rank: "Hoodlum V", group: "locker" },
  sleep: { name: "Bed", w: 3, d: 5, price: 150, rank: "Street Rat I", group: "locker" },
};

// Hiring fee rises by $100 for every worker you already have.
export const ROLES = {
  botanist: { name: "Botanist", pay: 200, fee: 1000, stations: 8, routes: 0 },
  chemist: { name: "Chemist", pay: 300, fee: 1500, stations: 4, routes: 0 },
  handler: { name: "Handler", pay: 200, fee: 1000, stations: 3, routes: 5 },
  cleaner: { name: "Cleaner", pay: 100, fee: 500, stations: 6, routes: 0 },
};
export const WORKS = {
  botanist: ["pot", "air", "bed", "spawn", "dry"],
  chemist: ["chem", "oven", "cauldron", "mixer"],
  handler: ["pack", "press"],
  cleaner: ["trash"],
};
export const PRODUCTS = {
  weed: { name: "Weed", rank: "Hoodlum V" },
  meth: { name: "Meth", rank: "Peddler I" },
  shroom: { name: "Shrooms", rank: "Hustler I" },
  coke: { name: "Cocaine", rank: "Enforcer I" },
};
