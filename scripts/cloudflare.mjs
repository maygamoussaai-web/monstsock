import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { gzipSync } from "node:zlib";

const action = process.argv[2];
if (!["preview", "deploy", "check"].includes(action)) {
  throw new Error("Action attendue : preview, deploy ou check.");
}
const redirectPath = resolve(".wrangler/deploy/config.json");
if (!existsSync(redirectPath)) {
  throw new Error("Exécutez npm run build avant cette commande.");
}
const redirect = JSON.parse(readFileSync(redirectPath, "utf8"));
const configPath = resolve(dirname(redirectPath), redirect.configPath);
const config = JSON.parse(readFileSync(configPath, "utf8"));
const entry = resolve(dirname(configPath), config.main);
const assets = resolve(dirname(configPath), config.assets.directory);
if (!existsSync(entry) || !existsSync(assets)) {
  throw new Error("Sortie Nitro incomplète : recompilez le projet.");
}
console.log(`Configuration générée : ${configPath}`);
console.log(`Entrée : ${entry} (${statSync(entry).size} octets)`);
console.log(`Assets : ${assets}`);
console.log(
  `Entrée gzip indicative : ${gzipSync(readFileSync(entry)).length} octets. La taille complète est mesurée par Wrangler.`,
);
const cli = join(process.cwd(), "node_modules/wrangler/bin/wrangler.js");
const args =
  action === "preview"
    ? ["dev", "--local", "--port", "8787"]
    : action === "check"
      ? ["deploy", "--dry-run", "--outdir", ".wrangler/dry-run"]
      : [
          "deploy",
          "--domain",
          "monstockapp.com",
          "--domain",
          "www.monstockapp.com",
          "--domain",
          "app.monstockapp.com",
        ];
const result = spawnSync(process.execPath, [cli, ...args, "--config", configPath], {
  stdio: "inherit",
  env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
