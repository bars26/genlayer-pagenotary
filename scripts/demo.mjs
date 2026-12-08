// Live run on GenLayer Studio against real web pages. Resumable: finished steps are kept in docs/demo-run.json and
// skipped on the next run.
//
//   node scripts/demo.mjs <contract> [phase]
//
// Phases: real (default), recheck (waits out the ten-minute gap), demo-before, demo-after (the demo page before and
// after it changes; run demo-after only once the changed page is live).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { homedir } from "os";
import { createAccount, generatePrivateKey } from "genlayer-js";
import { client, fund, log, read, setContract, sleep, write } from "./studio.mjs";

const [CONTRACT, PHASE = "real"] = process.argv.slice(2);
if (!/^0x[0-9a-fA-F]{40}$/.test(CONTRACT || "")) throw new Error("usage: node scripts/demo.mjs <contract> [phase]");
setContract(CONTRACT);

const DIR = `${homedir()}/.config/genlayer-demos`;
const KEYS = `${DIR}/pagenotary-demo.json`;
mkdirSync(DIR, { recursive: true, mode: 0o700 });
const keys = existsSync(KEYS) ? JSON.parse(readFileSync(KEYS, "utf8")) : { notary: generatePrivateKey() };
writeFileSync(KEYS, JSON.stringify(keys), { mode: 0o600 });
const notary = client(createAccount(keys.notary));

const OUT = new URL("../docs/demo-run.json", import.meta.url);
mkdirSync(new URL("../docs/", import.meta.url), { recursive: true });
const run = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : { contract: CONTRACT, steps: [] };
if (run.contract !== CONTRACT) throw new Error(`docs/demo-run.json is for ${run.contract}`);
const save = () => writeFileSync(OUT, JSON.stringify(run, null, 2));

async function step(name, fn) {
  if (run.steps.some((s) => s.name === name)) return console.log(`skip ${name} (done)`);
  console.log(`\n== ${name}`);
  const before = log.length;
  const note = await fn();
  run.steps.push({ name, at: new Date().toISOString(), note: note ?? null, txs: log.slice(before) });
  save();
}

const notarize = (url, kind, statement, opts) => write(notary, "notary", "notarize", [url, kind, statement], 0n, opts);
const recheck = (id) => write(notary, "notary", "recheck", [id]);
const latest = async (url, kind, statement) => JSON.parse(await read(notary, "latest", [url, kind, statement]));

/** Wait until the ten-minute gap since the last reading of this page and statement is over. */
async function gap(url, kind, statement) {
  const r = await latest(url, kind, statement);
  if (!r) return;
  const wait = Date.parse(`${r.at}Z`) + 10 * 60_000 + 20_000 - Date.now();
  if (wait > 0) {
    console.log(`  waiting ${Math.ceil(wait / 1000)} s for the ten-minute gap`);
    await sleep(wait);
  }
}

const GITHUB = "https://github.com/pricing";
const VERCEL = "https://vercel.com/pricing";
const PYTHON = "https://www.python.org/downloads/";
const DEMO = "https://pagenotary-demo-bars26.vercel.app/offer.html";
const DEMO_CLAIM = "Orders placed before 20 December arrive before Christmas";

await fund(notary.account.address, 5n);
await sleep(3000);

if (PHASE === "real") {
  await step("github: a price the page states", async () => {
    await notarize(GITHUB, "CLAIM", "GitHub Team costs $4 per user per month");
  });
  await step("vercel: a price the page states differently", async () => {
    await notarize(VERCEL, "CLAIM", "Vercel Pro costs $10 a month");
  });
  await step("python.org: exact words, decided by code", async () => {
    await notarize(PYTHON, "QUOTE", "Download Python 3.15.2");
  });
  await step("github: exact words the page does not contain", async () => {
    await notarize(GITHUB, "QUOTE", "Team $2 per user/month");
  });
  await step("refused: a page that is not https", async () => {
    await notarize("http://github.com/pricing", "CLAIM", "GitHub Team costs $4 per user per month", { expectError: true });
  });
} else if (PHASE === "recheck") {
  await step("github: the same page and statement read again", async () => {
    const r = await latest(GITHUB, "CLAIM", "GitHub Team costs $4 per user per month");
    await gap(GITHUB, "CLAIM", "GitHub Team costs $4 per user per month");
    await recheck(r.id);
  });
} else if (PHASE === "demo-before") {
  await step("demo shop: the page makes a delivery promise", async () => {
    await notarize(DEMO, "CLAIM", DEMO_CLAIM);
  });
} else if (PHASE === "demo-after") {
  await step("demo shop: the promise is taken back, the earlier record stays", async () => {
    const r = await latest(DEMO, "CLAIM", DEMO_CLAIM);
    await gap(DEMO, "CLAIM", DEMO_CLAIM);
    await recheck(r.id);
    const first = JSON.parse(await read(notary, "get_record", [r.id]));
    return `record ${r.id} still reads ${first.outcome}`;
  });
} else throw new Error(`unknown phase ${PHASE}`);

run.stats = JSON.parse(await read(notary, "stats"));
save();
console.log("\nstats", run.stats);
