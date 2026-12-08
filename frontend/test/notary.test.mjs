// The app's input checks follow the contract's own rules. Run: node --test test/*.test.mjs (Node 22.18+).
import test from "node:test";
import assert from "node:assert/strict";
import { cleanStatement, nextReading, pageUrlOk, statementProblem } from "../lib/contracts/types.ts";

test("pages: plain https on a public domain, like the contract", () => {
  for (const ok of ["https://github.com/pricing", "https://sub.example.co.uk/a?b=1#c", "https://example.org"]) assert.ok(pageUrlOk(ok), ok);
  for (const bad of ["http://github.com/", "https://10.0.0.1/", "https://printer.local/", "https://localhost/", "https://user:pw@example.org/",
    "javascript:alert(1)", `https://example.org/${"a".repeat(400)}`, ""]) assert.ok(!pageUrlOk(bad), bad);
});

test("statements: 8 to 280 characters after spacing is collapsed", () => {
  assert.equal(cleanStatement("  The  Pro\nplan  "), "The Pro plan");
  assert.equal(statementProblem("  short "), "Write at least 8 characters.");
  assert.equal(statementProblem("x".repeat(281)), "At most 280 characters (now 281).");
  assert.equal(statementProblem("The Pro plan costs $20 a month"), null);
});

test("the ten-minute gap before reading the same page and statement again", () => {
  const now = Date.parse("2026-12-09T12:05:00Z");
  assert.equal(nextReading("2026-12-09T12:00:00", now), "5 min");
  assert.equal(nextReading("2026-12-09T11:50:00", now), "");
  assert.equal(nextReading("", now), "");
});
