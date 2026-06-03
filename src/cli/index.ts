#!/usr/bin/env node
import { generatePassword, generateSecret, hashPassword } from "../server/crypto";
import { runMigrations } from "../server/storage/migrate";

async function migrateCommand(): Promise<void> {
  const url = process.env.DATABASE_URL;
  const tablePrefix = process.env.CEN_TABLE_PREFIX;
  if (!url) {
    console.error("✗ DATABASE_URL manquante. Ex. postgres://user:pwd@host:5432/db");
    process.exit(1);
  }
  console.log("→ Migration Postgres en cours…");
  const { contentTable, versionsTable } = await runMigrations({ url, tablePrefix });
  console.log(`✓ Tables prêtes : ${contentTable}, ${versionsTable}`);
}

function initCommand(): void {
  const secret = generateSecret(32);
  const password = generatePassword(16);
  const passwordHash = hashPassword(password);

  const line = "─".repeat(64);
  console.log(`\n${line}`);
  console.log("  content-editor-next — configuration de l'éditeur");
  console.log(line);
  console.log("\n1. Ajoute ces variables à ton .env (NE PAS committer) :\n");
  console.log(`EDIT_SECRET=${secret}`);
  console.log(`EDIT_USERNAME=admin`);
  console.log(`EDIT_PASSWORD_HASH=${passwordHash}`);
  console.log("\n2. Identifiants d'édition (mot de passe affiché UNE SEULE FOIS) :\n");
  console.log(`    identifiant : admin   (modifiable via EDIT_USERNAME)`);
  console.log(`    mot de passe : ${password}\n`);
  console.log("   → transmets-les au propriétaire du site par un canal sûr");
  console.log("     (ou via un lien magique signEditLink). Le hash seul est stocké.");
  console.log(`\n${line}\n`);
}

const cmd = process.argv[2];

switch (cmd) {
  case "init":
    initCommand();
    break;
  case "migrate":
    migrateCommand().catch((err) => {
      console.error("✗ Échec de la migration :", err.message);
      process.exit(1);
    });
    break;
  default:
    console.log("Usage: content-editor-next <command>");
    console.log("\nCommands:");
    console.log("  init     Génère EDIT_SECRET + un mot de passe d'édition et son hash");
    console.log("  migrate  Crée les tables Postgres (lit DATABASE_URL, CEN_TABLE_PREFIX)");
    process.exit(cmd ? 1 : 0);
}
