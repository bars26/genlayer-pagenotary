// Writes docs/REPRODUCTION.md from docs/demo-run.json (written by scripts/demo.mjs).
//   node scripts/reproduction.mjs
import { readFileSync, writeFileSync } from "fs";

const run = JSON.parse(readFileSync(new URL("../docs/demo-run.json", import.meta.url), "utf8"));
const EXPLORER = "https://explorer-studio.genlayer.com";
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ");
const cut = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);
const tx = (h) => (h ? `[${h.slice(0, 10)}…](${EXPLORER}/tx/${h})` : "");

const out = ["# Live run", ""];
out.push(
  `Run by \`scripts/demo.mjs\` on GenLayer Studio with a throwaway account, **notary**, that asks for every reading.`,
  `PageNotary: [\`${run.contract}\`](${EXPLORER}/address/${run.contract}).`,
  `To compare its code with this repository: \`node scripts/verify-code.mjs ${run.contract}\`. The run comes from [\`demo-run.json\`](demo-run.json).`,
  ""
);
for (const s of run.steps) {
  out.push(`## ${s.name}`, "", `${s.at.slice(0, 16).replace("T", " ")} UTC. ${s.note ?? ""}`, "");
  out.push("| Who | Call | Status | Result | Transaction |", "|---|---|---|---|---|");
  for (const t of s.txs) out.push(`| ${t.who} | \`${cell(cut(t.call, 120))}\` | ${t.status} / ${t.exec} | ${cell(cut(String(t.returned ?? t.refused ?? ""), 220))} | ${tx(t.hash)} |`);
  out.push("");
}
if (run.stats) out.push("## Totals", "", `\`stats()\` after the run: ${Object.entries(run.stats).map(([k, v]) => `${k} ${v}`).join(", ")}.`, "");
writeFileSync(new URL("../docs/REPRODUCTION.md", import.meta.url), out.join("\n"));
console.log("wrote docs/REPRODUCTION.md");
