/** Manual forward verification on a persistent private, local filesystem. */
import { readFileSync, realpathSync, statSync } from "node:fs";
import { resolve, dirname, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { captureForecast, attachObservation, rollingSummary } from "./forward.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const usage = "Usage: node eval/forward-cli.mjs capture --journal DIR --input FILE | attach --journal DIR --id SHA --input FILE | summary --journal DIR --from ISO --to ISO [--qualification FILE]";
const argsByCommand = {
  capture: { input: { type: "string" } },
  attach: { id: { type: "string" }, input: { type: "string" } },
  summary: { from: { type: "string" }, to: { type: "string" }, qualification: { type: "string" } },
};
const read = path => JSON.parse(readFileSync(resolve(path), "utf8"));
const inside = (parent, child) => {
  const rel = relative(parent, child);
  return rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + sep));
};
function qualification(path) {
  if (!path) return Object.create(null);
  const value = read(path);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("qualification must be a city-to-station map");
  const result = Object.create(null);
  for (const [city, stations] of Object.entries(value)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(city) || !Array.isArray(stations)
        || stations.some(id => typeof id !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,99}$/.test(id))) {
      throw new Error("invalid qualification entry");
    }
    result[city] = stations;
  }
  return result;
}
try {
  const [command, ...args] = process.argv.slice(2);
  if (!Object.hasOwn(argsByCommand, command)) throw new Error(usage);
  const { values } = parseArgs({ args, options: { journal: { type: "string" }, ...argsByCommand[command] }, strict: true });
  if (!values.journal) throw new Error(usage);
  // Require a pre-existing, dedicated directory, resolve symlinks and keep research records
  // outside the checkout. No network, scheduling, deployment or output-to-web support.
  const journal = realpathSync(resolve(values.journal));
  if (!statSync(journal).isDirectory() || inside(realpathSync(repo), journal)) {
    throw new Error("journal must be an existing private directory outside the repository");
  }
  for (const child of ["issued", "verified"]) {
    try {
      if (!inside(journal, realpathSync(resolve(journal, child)))) throw new Error("journal subdirectory escapes root");
    } catch (e) { if (e.code !== "ENOENT") throw e; }
  }
  let result;
  if (command === "capture" && values.input) result = captureForecast(journal, read(values.input));
  else if (command === "attach" && values.id && values.input) result = attachObservation(journal, values.id, read(values.input));
  else if (command === "summary" && values.from && values.to) result = rollingSummary(journal, values.from, values.to, qualification(values.qualification));
  else throw new Error(usage);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} catch (error) {
  process.stderr.write("Forward verification: " + error.message + "\n");
  process.exitCode = 1;
}
