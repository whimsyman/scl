// Every layout, drawn by hand as rows. See rows.mjs for the format and run "node tools/build.mjs" after a change.
// Rows run along walls and between pillars, and each room keeps the same mixing and packing corner for every product.

// Lockers stand side by side with their backs to the wall, in crew order.
const LK = { "barn-weed": "3b 4c 2h 1x", "barn-shroom": "4b 4c 2h", "barn-meth": "6c 4h", "barn-coke": "3b 5c 2h", "docks-weed": "4b 4c 3h 1x", "docks-shroom": "5b 4c 3h", "docks-meth": "8c 4h", "docks-coke": "4b 5c 3h", "manor-weed": "4b 4c 3h 1x", "manor-shroom": "5b 4c 3h", "manor-meth": "8c 4h", "manor-coke": "3b 5c 3h 1x" };
const bank = (id) => LK[id].split(" ").flatMap((x) => Array.from({ length: +x[0] }, (_, i) => `lk_${x[1]}${i + 1}`));
// Nine lockers line the three walls of the barn loft. Handler 1 gets theirs downstairs, at the end of the mixing aisle.
const barnUp = (id) => { const l = bank(id).filter((k) => k !== "lk_h1"); return [`upstairs 3,1 down: ${l[0]} ${l[1]} 1 ${l[2]}`, `upstairs 1,2 right: ${l.slice(3, 6).join(" ")}`, `upstairs 3,11 up: ${l[6]} ${l[7]} 1 ${l[8]}`, "37,26 left: lk_h1"]; };
// The docks office has one long wall for eight lockers and a shorter one opposite for four.
const docksUp = (id) => [`upstairs 1,1 down: ${bank(id).slice(0, 8).join(" ")}`, `upstairs 1,4 up: ${bank(id).slice(8).join(" ")}`];
const manorUp = (id) => [`upstairs 1,1 down: ${bank(id).slice(0, 5).join(" ")}`, `upstairs 1,11 up: ${bank(id).slice(5, 10).join(" ")}`, `upstairs 16,4 left: ${bank(id).slice(10).join(" ")}`];

// Barn: mixers fill the bottom wall bays with their closets straight across the aisle, packing sits by the doors.
const barnMix = [
  "2,29 up: m8 m7 1 m6 m5 1 m4 m3 1 m2 m1",
  "3,24 down: i8 i7 i6 i5 i4 i3 i2 i1",
];

// Docks: mixers run along the top wall with their closets straight across the aisle.
const docksMix = [
  "13,1 down: m1 m2 m3 m4 m5 m6 m7",
  "39,4 left: m8",
  "5,7 up: i1 i2 i3 i4 i5 i6 i7 i8",
  "39,9 left: press pack fin jars",
];

// Manor: both wings share one grid of cross aisles. In the right wing the aisle snakes down the room and the mix goes with it.
const manorMix = [
  "30,7 down: m1 m2 m3",
  "28,11 up: i1 i2 i3",
  "28,13 down: m6 m5 m4",
  "30,17 up: i6 i5 i4",
  "30,19 down: m7 m8 press pack",
  "30,23 up: i7 i8 fin jars",
];

// Bungalow: grow or cook in the bedroom, mix and pack in the big room, lockers around the front room.
const bungalowMix = [
  "18,14 down: m1 m2",
  "18,18 up: i1 i2",
  "18,20 down: m4 m3",
  "16,24 up: i4 2 i3",
  "14,17 right: pack press",
  "9,25 up: fin",
  "14,25 up: jars",
];
const bungalowLockers = (a, b, c, d, e) => [`1,14 right: lk_${a}`, `3,14 down: lk_${b}`, `8,14 down: lk_${c}`, `12,17 left: lk_${d} lk_${e}`];

// Storage unit: machines down both walls with one block between them, lockers in the corner by the door.
const storageLockers = (a, b, c) => [`1,13 right: lk_${a} lk_${b}`, `1,19 up: lk_${c} fin=srack`];

export const LAYOUTS = {
  "motel-room-weed": [
    "1,1 down: sup1 p1 p2 p3 p4",
    "11,1 left: pack jars",
    "1,9 up: d1 d2",
    "7,7 left: fin",
  ],
  "motel-room-meth": [
    "3,1 down: cs1 cA cB",
    "11,3 left: oB",
    "1,5 right: jars fin=srack",
    "1,9 up: oA",
    "6,7 left: pack",
  ],
  "motel-room-shroom": [
    "1,1 down: fin=srack sp1 p1 ac1 p2",
    "11,5 left: p3",
    "1,5 right: spsup sup1",
    "1,9 up: pack d1",
    "7,7 left: jars",
  ],
  "motel-room-coke": [
    "1,1 down: fin oA p1 ac1",
    "11,3 left: p2 p3",
    "1,5 right: sup1 jars",
    "4,5 up: pack",
    "4,7 left: kA",
  ],
  "motel-room-stash": [
    "3,1 down: s1 s2",
    "11,1 left: s3 press",
    "1,6 up: bed",
    "4,9 up: pack",
  ],

  "sweatshop-weed": [
    "4,1 down: p1 p2 sup1", "9,5 up: p3 p4 d3 d4",
    "13,1 down: d1 d2",
    "1,8 right: lk_b1",
    "1,11 up: fin pack jars",
  ],
  "sweatshop-shroom": [
    "4,1 down: sp1 sup1", "4,5 up: d1 d2 d3 p3 p4",
    "13,1 down: p1 p2", "17,3 left: ac1",
    "1,4 right: spsup", "1,8 right: lk_b1",
    "1,11 up: fin pack jars",
  ],
  "sweatshop-meth": [
    "3,6 up: cs1", "3,7 down: cA cB", "3,11 up: oA oB",
    "13,1 down: pack jars", "13,6 up: fin",
    "4,1 down: lk_c1",
  ],
  "sweatshop-coke": [
    "4,1 down: sup1 pack", "7,5 up: d1 d2 p3 p4",
    "13,1 down: p1 p2", "17,3 left: ac1",
    "1,3 right: fin=mrack jars", "10,7 left: lk_b1",
    "1,9 up: kA oA",
  ],

  "sewer-office-shroom": [
    "1,1 down: sp1 p1 p2 p3 p4 p5 p6",
    "5,5 up: d1 d2 d3 sup1=mrack",
    "1,5 right: press pack",
    "5,7 down: m3 m2 m1",
    "6,11 up: i3=mrack i2=closet i1=closet",
    "1,12 right: fin",
    "4,13 left: jars spsup",
  ],
  "sewer-office-weed": [
    "1,1 down: p1 p2 p3 p4 p5 p6 sup1=rack",
    "5,5 up: d1 d2 d3 d4",
    "1,5 right: press pack",
    "5,7 down: m3 m2 m1",
    "6,11 up: i3=mrack i2=closet i1=closet",
    "1,12 right: fin",
    "4,13 left: jars",
  ],
  "sewer-office-meth": [
    "1,1 down: cA cB cC cD",
    "5,5 up: oA oB oC",
    "1,5 right: press pack",
    "5,7 down: m3 m2 m1",
    "6,11 up: i3=mrack i2=closet i1=closet",
    "1,12 right: cs1=rack",
    "4,13 left: jars fin=srack",
  ],
  "sewer-office-stash": [
    "1,1 down: s1 s2 s3 s4",
    "5,5 up: s5 s6 s7",
    "1,5 right: press pack",
    "5,7 down: s8 s9",
    "6,11 up: s10",
    "12,10 left: bed",
  ],
  "sewer-office-coke": [
    "1,1 down: p1 p2 p3 p4 p5 p6",
    "13,1 left: kA",
    "5,5 up: d1 d2 oA",
    "1,5 right: press pack",
    "5,7 down: m3 m2 m1",
    "6,11 up: i3=mrack i2=closet i1=closet",
    "1,12 right: sup1=rack",
    "4,13 left: jars fin=srack",
  ],

  "storage-unit-weed": [
    "1,1 right: d1 d2 d3 sup1",
    "5,3 left: p1 p2 p3 p4", "5,11 right: pack",
    "9,1 left: m1 m2 m3", "9,13 left: i3 i2",
    "5,15 left: jars", "6,15 right: i1",
    ...storageLockers("b1", "c1", "h1"),
  ],
  "storage-unit-shroom": [
    "1,1 right: sp1 d1 d2 sup1=srack",
    "5,3 left: p1 p2 ac1 p3 p4",
    "9,1 left: m1 m2 pack", "9,13 left: jars i2",
    "5,13 left: spsup", "6,13 right: i1",
    ...storageLockers("b1", "c1", "h1"),
  ],
  "storage-unit-meth": [
    "1,1 right: oA oB oC",
    "5,3 left: cA cB cC",
    "9,1 left: m1 pack cs1", "9,13 left: jars i1",
    ...storageLockers("c1", "c2", "h1"),
  ],
  "storage-unit-coke": [
    "1,1 down: kA", "1,5 right: d1 d2 sup1=srack",
    "5,7 left: p1 p2 ac1 p3 p4",
    "9,1 left: oA m1 pack", "9,13 left: jars i1",
    ...storageLockers("b1", "c1", "h1"),
  ],
  "storage-unit-line": [
    "9,1 left: m3 m2 m1", "9,13 left: raw",
    "5,4 right: i3 i2 i1",
    "1,1 right: i4 m4 press pack jars",
    "3,1 down: lk_c1 lk_c2", "1,19 up: lk_h1 fin=srack",
  ],

  "bungalow-weed": [
    "1,1 right: d1 d2 d3 d4", "5,3 left: p1 p2 p3 p4",
    "11,1 left: d5 d6 d7 d8", "7,3 right: p5 p6 p7 p8",
    "3,1 down: sup1", "8,1 down: sup2",
    ...bungalowMix, ...bungalowLockers("b1", "b2", "c1", "c2", "h1"),
  ],
  "bungalow-shroom": [
    "1,1 right: d1 d2 d3 sup1", "5,1 left: p1 p2 ac1 p3 p4",
    "11,1 left: d4 d5 d6 sup2", "7,1 right: p5 p6 ac2 p7 p8",
    "1,17 right: sp1", "3,22 up: sp2 spsup",
    "25,16 left: raw=srack",
    ...bungalowMix, ...bungalowLockers("b1", "b2", "c1", "h1", "h2"),
  ],
  "bungalow-meth": [
    "1,1 down: cA cB cs1", "1,5 up: oA oB",
    "1,7 down: cC cD", "1,11 up: oC", "8,11 up: oD",
    "25,16 left: raw=srack",
    ...bungalowMix, ...bungalowLockers("c1", "c2", "c3", "h1", "h2"),
  ],
  "bungalow-coke": [
    "1,1 right: sup1=srack d1 d2 oA", "5,1 left: p1 p2 ac1 p3 p4",
    "11,1 left: sup2=srack d3 d4 oB", "7,1 right: p5 p6 ac2 p7 p8",
    "1,17 up: kA kB",
    ...bungalowMix, ...bungalowLockers("b1", "b2", "c1", "c2", "h1"),
  ],

  "barn-weed": [
    "6,1 down: t1", "13,1 down: t2", "22,1 down: t3",
    "4,7 right: d1 d2 d3 d4", "8,7 left: p1 p2 sup1 p3 p4",
    "11,7 right: p5 p6 sup2 p7 p8", "15,7 left: d5 d6 d7 d8",
    "20,7 right: d9 d10 d11 d12", "24,7 left: p9 p10 sup3 p11 p12",
    "4,22 up: press jars pack fin raw",
    ...barnMix, ...barnUp("barn-weed"),
  ],
  "barn-shroom": [
    "8,1 down: spsup 1 sup1 sp1 1 p1 p2 p3 p4",
    "15,5 up: d1 d2", "24,5 up: ac1 d3",
    "4,7 right: d4 d5 d6", "8,7 left: p5 p6 p7 ac2 p8 p9",
    "11,7 right: p10 p11 p12 ac3 p13 p14", "15,7 left: d7 d8 d9",
    "20,7 right: d10 d11 d12", "24,7 left: p15 p16 p17 ac4 p18 p19",
    "4,22 up: press jars pack fin raw",
    ...barnMix, ...barnUp("barn-shroom"),
  ],
  "barn-meth": [
    "2,1 down: cA cB 1 cC cD 1 cE cF 1 cG cH", "3,5 up: oA oB oC oD 2 oE oF oG oH",
    "15,7 down: cs1 2 cs2",
    "4,22 up: press jars pack fin", "37,22 left: raw",
    ...barnMix, ...barnUp("barn-meth"),
  ],
  "barn-coke": [
    "2,1 down: kA oA 1 kB oB 1 kC oC 1 kD oD",
    "4,7 right: d1 d2 sup1 d3", "8,7 left: p1 ac1 p2 p3 p4 p5",
    "11,7 right: p6 p7 p8 p9 ac2 p10", "15,7 left: d4 d5 sup2 d6",
    "20,7 right: d7 d8 sup3 d9", "24,7 left: p11 ac3 p12 p13 p14 p15", "26,15 up: ac4",
    "30,9 up: kE", "30,13 down: oE",
    "4,22 up: press jars pack fin", "37,22 left: raw",
    ...barnMix, ...barnUp("barn-coke"),
  ],

  "docks-warehouse-weed": [
    "9,9 down: raw",
    "3,12 right: d1 d2 d3 d4", "7,12 left: p1 p2 sup1 p3 p4",
    "9,12 right: p5 p6 sup2 p7 p8", "13,12 left: d5 d6 d7 d8",
    "15,12 right: d9 d10 d11 d12", "19,12 left: p9 p10 sup3 p11 p12",
    "21,12 right: p13 p14 sup4 p15 p16", "25,12 left: d13 d14 d15 d16",
    "13,27 up: t1 3 t2 3 t3 3 t4",
    ...docksMix, ...docksUp("docks-weed"),
  ],
  "docks-warehouse-shroom": [
    "3,9 down: raw sup1 sp1 spsup 1 sp5 sup2",
    "3,13 right: d1 d2 d3", "7,13 left: p1 p2 ac1 p3 p4",
    "9,13 right: p5 p6 p7 ac2 p8 p9", "13,13 left: d4 d5 d6",
    "15,13 right: d7 d8 d9", "19,13 left: p10 p11 ac3 p12 p13 p14",
    "21,13 right: p15 p16 p17 ac4 p18 p19", "25,13 left: d10 d11 d12",
    "13,27 up: d13 d14 p20 p21 ac5 p22 p23 d15",
    ...docksMix, ...docksUp("docks-shroom"),
  ],
  "docks-warehouse-meth": [
    "3,9 down: cA cB cC cD cE cF", "3,13 up: oA oB oC oD oE oF",
    "3,15 down: cG cH cI cJ cK", "3,19 up: oG oH oI oJ oK",
    "3,21 down: cs1 cs2 cs3", "4,4 down: raw",
    ...docksMix, ...docksUp("docks-meth"),
  ],
  "docks-warehouse-coke": [
    "13,1 down: m8 m7 m6 m5 m4 m3 m2", "39,4 left: m1",
    "5,7 up: i8 i7 i6 i5 i4 i3 i2 i1",
    "40,8 left: raw",
    "1,3 right: pack press", "1,24 right: fin", "4,4 down: leaf jars",
    "3,11 right: d1 d2 sup1 d3", "7,11 left: p1 p2 ac1 p3 p4 p5",
    "9,11 right: p6 p7 p8 p9 ac2 p10", "13,11 left: d4 d5 sup2 d6",
    "15,11 right: d7 d8 sup3 d9", "19,11 left: p11 ac3 p12 p13 p14 p15",
    "21,11 right: p16 p17 p18 p19 ac4 p20", "25,11 left: d10 d11 sup4 d12",
    "13,25 up: oA kA kB kC oB 4 oC",
    "37,12 left: kD kE kF", "32,12 right: oD oE oF",
    ...docksUp("docks-coke"),
  ],

  "manor-weed": [
    "1,1 down: t1 d1 d2 d3 d4 t2", "3,5 up: p1 p2 sup1 p3 p4",
    "3,7 down: d5 d6 d7 d8", "3,11 up: p5 p6 sup2 p7 p8",
    "3,13 down: p9 p10 sup3 p11 p12", "3,17 up: d9 d10 d11 d12",
    "3,19 down: p13 p14 sup4 p15 p16", "1,23 up: t3 d13 d14 d15 d16 t4",
    "30,6 up: raw",
    ...manorMix, ...manorUp("manor-weed"),
  ],
  "manor-shroom": [
    "2,1 down: d1 d2 d3 sp1", "2,5 up: p1 p2 ac1 p3 p4",
    "2,7 down: d4 d5 d6 sup1", "2,11 up: p5 p6 ac2 p7 p8 p9",
    "2,13 down: p10 p11 p12 ac3 p13 p14", "2,17 up: d7 d8 d9 sup2",
    "2,19 down: p15 p16 ac4 p17 p18", "2,23 up: d10 d11 d12 sp4",
    "30,1 down: d13 d14 d15 sp5", "30,5 up: p19 p20 ac5 p21 p22 sup3",
    "18,7 right: spsup 1 raw",
    ...manorMix, ...manorUp("manor-shroom"),
  ],
  "manor-meth": [
    "2,1 down: cA cB cC", "2,5 up: oA oB oC",
    "2,7 down: cD cE cF", "2,11 up: oD oE oF",
    "2,13 down: cG cH cI", "2,17 up: oG oH oI",
    "2,19 down: cJ cK cs3", "2,23 up: oJ oK",
    "18,7 right: cs1 cs2 raw",
    ...manorMix, ...manorUp("manor-meth"),
  ],
  "manor-coke": [
    "1,1 down: kA kB kC", "16,10 left: leaf",
    "2,7 down: d1 d2 d3 sup1", "2,11 up: p1 p2 ac1 p3 p4 p5",
    "2,13 down: p6 p7 ac2 p8 p9 p10", "2,17 up: d4 d5 d6 sup2",
    "2,19 down: p11 p12 ac3 p13 p14 p15", "2,23 up: d7 d8 d9 sup3 t1",
    "18,7 right: oA oB oC",
    "30,1 down: kD oD", "43,1 left: raw", "39,1 down: t2",
    ...manorMix, ...manorUp("manor-coke"),
  ],
};
