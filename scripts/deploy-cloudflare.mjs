import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const token = process.env.CLOUDFLARE_API_TOKEN?.trim() ?? "";
const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? "";
if (!token || !account) {
  console.log("deploy: skipped because CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is not set");
  process.exit(0);
}

function run(args) {
  const result = spawnSync("npx", ["wrangler", ...args], { stdio: "inherit", env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function capture(args) {
  const result = spawnSync("npx", ["wrangler", ...args], { encoding: "utf8", env: process.env });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || "");
    process.exit(result.status ?? 1);
  }
  return result.stdout;
}

const listed = capture(["d1", "list", "--json"]);
const databases = JSON.parse(listed);
let database = databases.find((entry) => entry.name === "art-income-tracker");
const databaseId = (entry) => entry?.uuid || entry?.id || entry?.database_id;
if (!database) {
  console.log("deploy: creating D1 database art-income-tracker");
  run(["d1", "create", "art-income-tracker"]);
  const again = JSON.parse(capture(["d1", "list", "--json"]));
  database = again.find((entry) => entry.name === "art-income-tracker");
}
if (!databaseId(database)) {
  console.error("deploy: could not find D1 database id");
  process.exit(1);
}

const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, ""));
config.d1_databases[0].database_id = databaseId(database);
writeFileSync("wrangler.jsonc", `${JSON.stringify(config, null, 2)}\n`);

const projects = capture(["pages", "project", "list"]);
if (!projects.includes("art-income-tracker")) {
  console.log("deploy: creating Pages project art-income-tracker");
  run(["pages", "project", "create", "art-income-tracker", "--production-branch", "main"]);
}

run(["d1", "migrations", "apply", "art-income-tracker", "--remote"]);
run(["pages", "deploy", "dist", "--project-name", "art-income-tracker", "--commit-dirty=true"]);
