#!/usr/bin/env node
// Prints the value to store in ADMIN_PASSWORD_HASH for the back office account.
//   node scripts/hash-password.mjs
// The password is read from the terminal without being shown, and never written anywhere.
import { randomBytes, scryptSync } from "node:crypto";
import { stdin, stdout } from "node:process";

function readHidden(prompt) {
  return new Promise((resolve) => {
    stdout.write(prompt);
    if (!stdin.isTTY) {
      let piped = "";
      stdin.on("data", (chunk) => (piped += chunk));
      stdin.on("end", () => resolve(piped.replace(/\r?\n$/, "")));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    let typed = "";
    stdin.on("data", (key) => {
      const char = key.toString();
      if (char === "\r" || char === "\n" || char === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdout.write("\n");
        resolve(typed);
      } else if (char === "\u0003") {
        process.exit(1);
      } else if (char === "\u007f") {
        typed = typed.slice(0, -1);
      } else {
        typed += char;
      }
    });
  });
}

const password = await readHidden("Mot de passe du back office : ");
if (password.length < 12) {
  console.error("Choisissez un mot de passe d'au moins 12 caractères.");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
console.log(`scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
