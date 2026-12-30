import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { SETUPS } from "../data/setups.js";
import { rankValue } from "../lib/game.js";
import { shopping } from "../lib/shelves.js";
import { ROUNDS, lock, unlock } from "../tools/lock.mjs";

const file = (p) => new URL("../" + p, import.meta.url), read = (p) => fs.readFileSync(file(p), "utf8");
// The list and the password only exist on the owner's computer, so the tests that need them are skipped elsewhere.
const list = fs.existsSync(file("private/commands.json")) && JSON.parse(read("private/commands.json")), secret = fs.existsSync(file(".admin-password")) && read(".admin-password").split(/\r?\n/)[0].trim();

// app.js draws into a page. These tests only use its lists.
globalThis.document = { querySelector: () => null }; globalThis.localStorage = { getItem: () => null };
const app = await import("../app.js");

test("every stage of the roadmap can be built at its rank", () => {
  for (const [name, rank, , setups] of app.ROAD) for (const [id, step] of setups) {
    const s = SETUPS.find((x) => x.id === id); assert.ok(s?.steps[step - 1], `${id} has step ${step}`);
    assert.ok(rankValue(s.steps[step - 1].rank) <= rankValue(rank), `${id} fits ${name}`);
  }
});

test("the lock opens with its password and nothing else", async () => {
  const box = await lock("secret", "a long password"); assert.equal(await unlock(box, "a long password"), "secret");
  await assert.rejects(unlock(box, "a long passwore"));
});

test("the vault is locked properly", () => {
  const v = JSON.parse(read("admin/vault.json")); assert.deepEqual(Object.keys(v).sort(), ["data", "iv", "rounds", "salt"]);
  assert.equal(v.rounds, ROUNDS); assert.equal(Buffer.from(v.salt, "base64").length, 16); assert.equal(Buffer.from(v.iv, "base64").length, 12);
});

test("the password and the plain command list stay out of git", () => {
  const rules = read(".gitignore").split(/\r?\n/); assert.ok(rules.includes("/private/") && rules.includes("/.admin-password"));
  const tracked = execFileSync("git", ["ls-files"], { cwd: file("."), encoding: "utf8" }).split("\n"); assert.ok(!tracked.some((f) => f.startsWith("private/") || f.includes("admin-password")));
});

test("no public file shows a console command", { skip: !list }, () => {
  const words = list.groups.flatMap((g) => g.commands.map((c) => c.word)).filter((w) => w.length > 8), parts = Object.values(list.lines).map((l) => l.split("{")[0]);
  const all = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: file("."), encoding: "utf8" }).split("\n").filter((f) => f && f !== "admin/vault.json" && fs.existsSync(file(f)));
  for (const f of all) { const text = read(f); for (const w of words) assert.ok(!text.includes(w), `${f} shows a command`); for (const p of parts) assert.ok(!text.includes("`" + p) && !text.includes('"' + p), `${f} shows a command line`); }
});

test("the vault holds the current list", { skip: !list || !secret }, async () => assert.equal(await unlock(JSON.parse(read("admin/vault.json")), secret), read("private/commands.json")));

test("every shopping line has an item for the admin page", { skip: !list }, () => {
  const names = new Set(list.lists.items.map((i) => i[1]));
  for (const s of SETUPS) for (let step = 1; step <= s.steps.length; step++) {
    Object.assign(app.st, { id: s.id, step });
    for (const r of app.gearList(s, s.items.filter((i) => i.step <= step))) assert.ok(names.has(r.n), `${r.n} in ${s.id}`);
    for (const o of shopping(s, step)) assert.ok(names.has(o.name === "Plain weed" ? "OG Kush" : o.name), `${o.name} in ${s.id}`);
  }
});
