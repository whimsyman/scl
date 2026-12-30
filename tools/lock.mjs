// Encrypts the admin page's commands with your password.
//   node tools/lock.mjs          private/commands.json -> admin/vault.json
//   node tools/lock.mjs --open   admin/vault.json -> private/commands.json
// The password is the first line of .admin-password. If there is no such file, a strong one is made for you.
import fs from "node:fs";
import { randomInt, webcrypto as crypto } from "node:crypto";

const file = (p) => new URL("../" + p, import.meta.url);
const b64 = (b) => Buffer.from(b).toString("base64"), raw = (s) => Buffer.from(s, "base64");
export const ROUNDS = 600000;

async function keyFrom(password, salt, rounds) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function lock(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(password, salt, ROUNDS), new TextEncoder().encode(text));
  return { rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(data) };
}
export async function unlock(v, password) {
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw(v.iv) }, await keyFrom(password, raw(v.salt), v.rounds), raw(v.data)));
}

if (process.argv[1]?.endsWith("lock.mjs")) {
  if (!fs.existsSync(file(".admin-password"))) {
    // No letters or digits that look alike. 20 of them is about 98 bits.
    const abc = "abcdefghjkmnpqrstuvwxyz23456789", part = () => Array.from({ length: 5 }, () => abc[randomInt(abc.length)]).join("");
    fs.writeFileSync(file(".admin-password"), [part(), part(), part(), part()].join("-") + "\n");
    console.log("Made a new password in .admin-password");
  }
  const password = fs.readFileSync(file(".admin-password"), "utf8").split(/\r?\n/)[0].trim();
  if (password.length < 12) { console.error("Use at least 12 characters. Anyone can download the locked file and guess, so a short password won't hold."); process.exit(1); }
  if (process.argv.includes("--open")) {
    const text = await unlock(JSON.parse(fs.readFileSync(file("admin/vault.json"), "utf8")), password).catch(() => { console.error("That password doesn't open admin/vault.json"); process.exit(1); });
    fs.mkdirSync(file("private/"), { recursive: true }); fs.writeFileSync(file("private/commands.json"), text); console.log("Wrote private/commands.json");
  } else {
    const text = fs.readFileSync(file("private/commands.json"), "utf8"); JSON.parse(text);
    fs.mkdirSync(file("admin/"), { recursive: true }); fs.writeFileSync(file("admin/vault.json"), JSON.stringify(await lock(text, password)) + "\n"); console.log("Locked admin/vault.json");
  }
}
