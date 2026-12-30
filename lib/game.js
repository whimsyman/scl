// Stations, supplies, prices, unlock ranks and worker rules.
// Prices, ranks and footprints: schedule1.app layout builder and the Schedule 1 wiki, checked against the game's own files (0.4.9).

export const RANKS = ["Street Rat", "Hoodlum", "Peddler", "Hustler", "Bagman", "Enforcer"];
export const rankValue = (r) => {
  const [, title, tier] = r.match(/^(.*) (I|II|III|IV|V)$/);
  return RANKS.indexOf(title) * 5 + ["I", "II", "III", "IV", "V"].indexOf(tier);
};

// w is the front edge, d the depth. Storage also has its slots, how many show in one row of its window,
// and the closet that stands on the same tiles. rank is when you can really buy it: a pot's own rank is Street Rat IV,
// but only Oscar's Store sells pots, and that opens at Hoodlum V. Three pieces have no rank and wait for Fungal Phil
// instead (needs), so theirs is a guess at when that is. A locker has none either, but you can't hire before Hoodlum V.
export const ITEMS = {
  pot: { name: "Moisture-Preserving Pot", w: 2, d: 2, price: 50, rank: "Hoodlum V", group: "grow" },
  air: { name: "Air Pot", w: 2, d: 2, price: 120, rank: "Peddler III", group: "grow" },
  bed: { name: "Mushroom Bed", w: 2, d: 2, price: 200, rank: "Hustler I", needs: "Fungal Phil", group: "grow" },
  spawn: { name: "Mushroom Spawn Station", w: 4, d: 2, price: 1500, rank: "Hustler I", needs: "Fungal Phil", group: "grow" },
  dry: { name: "Drying Rack", w: 3, d: 2, price: 250, rank: "Hustler III", group: "dry" },
  heat: { name: "AC Unit (Heat)", w: 2, d: 2, price: 1800, rank: "Hustler I", needs: "Fungal Phil", group: "heat" },
  cool: { name: "AC Unit (Cool)", w: 2, d: 2, price: 1800, rank: "Hustler I", needs: "Fungal Phil", group: "cool" },
  chem: { name: "Chemistry Station", w: 4, d: 2, price: 1000, rank: "Hoodlum V", group: "cook" },
  oven: { name: "Lab Oven", w: 4, d: 2, price: 1000, rank: "Hoodlum V", group: "cook" },
  cauldron: { name: "Cauldron", w: 4, d: 4, price: 3000, rank: "Enforcer I", group: "cook" },
  mixer: { name: "Mixing Station Mk2", w: 4, d: 2, price: 2000, rank: "Peddler II", group: "mix" },
  pack: { name: "Packaging Station Mk2", w: 4, d: 2, price: 750, rank: "Hoodlum V", group: "pack" },
  press: { name: "Brick Press", w: 2, d: 2, price: 800, rank: "Bagman V", group: "pack" },
  rack: { name: "Large Storage Rack", w: 4, d: 1, price: 60, rank: "Street Rat I", group: "store", slots: 8, cols: 4, swap: "lcloset" },
  mrack: { name: "Medium Storage Rack", w: 3, d: 1, price: 45, rank: "Street Rat I", group: "store", slots: 6, cols: 6, swap: "mcloset" },
  srack: { name: "Small Storage Rack", w: 2, d: 1, price: 30, rank: "Street Rat I", group: "store", slots: 4, cols: 4, swap: "scloset" },
  scloset: { name: "Small Storage Closet", w: 2, d: 1, price: 150, rank: "Bagman I", group: "store", slots: 6, cols: 6 },
  mcloset: { name: "Medium Storage Closet", w: 3, d: 1, price: 225, rank: "Bagman I", group: "store", slots: 8, cols: 4 },
  lcloset: { name: "Large Storage Closet", w: 4, d: 1, price: 300, rank: "Bagman I", group: "store", slots: 12, cols: 6 },
  closet: { name: "Huge Storage Closet", w: 4, d: 2, price: 500, rank: "Bagman I", group: "store", slots: 20, cols: 10 },
  trash: { name: "Trash Can", w: 2, d: 2, price: 25, rank: "Street Rat I", group: "trash" },
  locker: { name: "Locker", w: 3, d: 1, price: 150, rank: "Hoodlum V", group: "locker" },
  sleep: { name: "Bed", w: 3, d: 5, price: 150, rank: "Street Rat I", group: "locker" },
};

// Oscar sells every pot, light and station, the hardware stores the rest.
const HARDWARE = ["heat", "cool", "store", "trash", "locker"];
export const soldAt = (t) => (HARDWARE.includes(t.group) ? "Hardware store" : "Oscar's Store");
// What you carry to work in a room without workers.
export const TOOLS = { can: { name: "watering can", price: 15 }, spray: { name: "spray bottle", price: 15 }, trim: { name: "plant trimmers", price: 10, better: "Electric ones", cost: 50, rank: "Street Rat V" } };

// The hiring fee rises by $100 for every worker you've hired before, in any room, but never by more than $500.
export const HIRE_MORE = { each: 100, most: 500 };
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
  meth: { name: "Meth", rank: "Hoodlum V" },
  shroom: { name: "Shrooms", rank: "Hustler I" },
  coke: { name: "Cocaine", rank: "Enforcer I" },
};

// The light over every pot, and the one to hang until it unlocks.
export const LIGHT = { name: "Full Spectrum Grow Light", price: 200, rank: "Peddler V", before: "LED Grow Light", cheap: 80 };

// What one batch uses. per is how many units the batch makes. A bag of extra long-life soil lasts three harvests.
export const SUPPLIES = {
  weed: { per: 12, use: { "Granddaddy Purple Seed": 1, "Extra Long-Life Soil": 1 / 3, Fertilizer: 1 } },
  shroom: { per: 16, use: { "Spore Syringe": 1, "Grain Bag": 1, "Mushroom Substrate": 1, Fertilizer: 1 } },
  meth: { per: 10, use: { Acid: 1, Phosphorus: 1, Pseudo: 1 } },
  coke: { per: 6, use: { "Coca Seed": 1, "Extra Long-Life Soil": 1 / 3, Fertilizer: 1, Gasoline: 0.6 } },
};
export const JAR = { size: 5 };
export const BRICK = { size: 20 };

// What you buy besides mixing ingredients, which are in mix.js. Where unlock is set, rank is when the stations that use it
// unlock, because the supplier itself has no rank.
export const GOODS = {
  "Granddaddy Purple Seed": { price: 45, shop: "Albert Hoover", rank: "Hoodlum IV" },
  "Coca Seed": { price: 150, shop: "Salvador Moreno", rank: "Enforcer I", unlock: "Unlock the supplier first" },
  "Extra Long-Life Soil": { price: 60, shop: "Hardware store", rank: "Hoodlum III" },
  Fertilizer: { price: 30, shop: "Hardware store", rank: "Street Rat IV" },
  "Spore Syringe": { price: 120, shop: "Fungal Phil", rank: "Hustler I", unlock: "Unlock the supplier first" },
  "Grain Bag": { price: 20, shop: "Fungal Phil", rank: "Hustler I", unlock: "Unlock the supplier first" },
  "Mushroom Substrate": { price: 60, shop: "Fungal Phil", rank: "Hustler I", unlock: "Unlock the supplier first" },
  Acid: { price: 40, shop: "Oscar's Store", rank: "Hoodlum V" },
  Phosphorus: { price: 40, shop: "Oscar's Store", rank: "Hoodlum V" },
  Pseudo: { price: 80, shop: "Shirley Watts", rank: "Hustler III", before: "Low-Quality Pseudo" },
  "Low-Quality Pseudo": { price: 60, shop: "Shirley Watts", rank: "Hoodlum I" },
  Jar: { price: 3, shop: "Gas-Mart", rank: "Street Rat III" },
};

// Who sells them, in shopping order. The shops with an about line are listed on the Supplies page.
export const SHOPS = {
  "Gas-Mart": { when: "Open all day", about: "Two of them in town. Both sell every mixing ingredient, plus gasoline and jars." },
  "Hardware store": { when: "6 AM to 8 PM", about: "Two of them as well. Soil, fertilizer, jars, racks, closets, lockers and AC units." },
  "Oscar's Store": { when: "Warehouse, after 6 PM", about: "The only place for pots, grow lights, drying racks, mixers and everything you cook with. Also acid, phosphorus, long-life soil, gasoline and jars. Cash only. The Warehouse opens at Hoodlum V." },
  "Albert Hoover": { when: "Supplier", about: "Weed seeds, with Granddaddy Purple from Hoodlum IV." },
  "Shirley Watts": { when: "Supplier", about: "Pseudo in three qualities, and the meth comes out the same: Poor from Low-Quality, Standard from the normal one and Premium from High-Quality ($110, Bagman V). Become friendly with Meg Cooley or Jerry Montero in Westville, which opens at Hoodlum I." },
  "Fungal Phil": { when: "Supplier", about: "Spore syringes, grain bags and mushroom substrate. Fertilizer too. Once he sells to you, the shops also start selling mushroom beds, spawn stations and AC units. Cut cartel influence in Westville to 300 to open Downtown, then become friendly with Elizabeth Homley or Kevin Oakley." },
  "Salvador Moreno": { when: "Supplier", about: "Coca seeds, at the same price however you order them. Cut cartel influence in Downtown to 300 to open the Docks, then become friendly with Javier Pérez, Mac Cooper or Kelly Reynolds." },
  "Your other rooms": { when: "Bring it over" },
};

// The version of a supply you can buy at a rank.
export const buyable = (name, rank) => (GOODS[name]?.before && rankValue(rank) < rankValue(GOODS[name].rank) ? GOODS[name].before : name);

// How many fit in one slot. Everything that isn't listed stacks to 20.
const TENS = [...Object.keys(GOODS).filter((n) => n !== "Jar"), "Shroom Spawn"];
export const stackOf = (name) => (TENS.includes(name) ? 10 : 20);
