/** Records as PageNotary's views return them (JSON), and display helpers. */

export type Kind = "QUOTE" | "CLAIM";
export type Outcome = "SAYS" | "CONTRADICTS" | "DOES_NOT_SAY" | "UNCLEAR";

export interface NotaryRecord {
  id: number;
  series: string;
  url: string;
  host: string;
  kind: Kind;
  statement: string;
  outcome: Outcome;
  reason: string;
  quote: string;
  context: string;
  title: string;
  text_chars: number;
  text_sha256: string;
  at: string;
  by: string;
  previous: string;
  change: string;
}

export interface Stats {
  records: number;
  pages: number;
  SAYS: number;
  CONTRADICTS: number;
  DOES_NOT_SAY: number;
  UNCLEAR: number;
}

export const LIST_LIMIT = 25;
export const MAX_URL = 400;
export const MIN_STATEMENT = 8;
export const MAX_STATEMENT = 280;
export const GAP_MINUTES = 10;

/** The contract's own rule for a page address: plain https:// on a public domain name. */
export function pageUrlOk(raw: string): boolean {
  const u = raw.trim();
  if (!u || u.length > MAX_URL || !/^https:\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]{1,5})?(\/[!-~]*)?$/.test(u)) return false;
  let h = "";
  try {
    h = new URL(u).hostname.toLowerCase();
  } catch {
    return false;
  }
  return !!h && !/^[0-9.]+$/.test(h) && !/\.(local|localhost|internal)$/.test(h);
}

/** The statement as the contract stores it: spacing collapsed. */
export const cleanStatement = (raw: string) => raw.normalize("NFKC").replace(/\s+/g, " ").trim();

export function statementProblem(raw: string): string | null {
  const n = cleanStatement(raw).length;
  if (n < MIN_STATEMENT) return `Write at least ${MIN_STATEMENT} characters.`;
  if (n > MAX_STATEMENT) return `At most ${MAX_STATEMENT} characters (now ${n}).`;
  return null;
}

/** Contract times are UTC without a zone. */
export const at = (iso: string) => Date.parse(`${iso}Z`);

export function formatTime(iso: string): string {
  return iso ? `${iso.slice(0, 16).replace("T", " ")} UTC` : "";
}

/** How long until the same page and statement can be read again, or "" if it can be now. */
export function nextReading(iso: string, now: number): string {
  if (!iso) return "";
  const ready = at(iso) + GAP_MINUTES * 60_000;
  if (ready <= now) return "";
  return `${Math.ceil((ready - now) / 60_000)} min`;
}

export const short = (a: string) => (a && a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

export const OUTCOME: Record<Outcome, { label: string; tone: "good" | "bad" | "muted" | "busy"; blurb: string }> = {
  SAYS: { label: "Says it", tone: "good", blurb: "The page makes the statement. The quote is copied from the page." },
  CONTRADICTS: { label: "Says otherwise", tone: "bad", blurb: "The page says something that cannot be true at the same time. The quote shows it." },
  DOES_NOT_SAY: { label: "Does not say it", tone: "muted", blurb: "The page says nothing either way." },
  UNCLEAR: { label: "Unclear", tone: "busy", blurb: "The validators could not get a firm reading of the page." },
};

export const KIND: Record<Kind, { label: string; hint: string }> = {
  CLAIM: {
    label: "A statement",
    hint: "In your own words, for example: The Pro plan costs $20 a month. A model reads the page and must quote the passage that shows it; code checks that the quote is on the page.",
  },
  QUOTE: {
    label: "Exact words",
    hint: "Words that must appear on the page as they are. Code alone decides (case, spacing, quote marks and dashes ignored); no model is asked.",
  },
};

export function formatGen(v: string | bigint | undefined, digits = 4): string {
  let n = 0n;
  try {
    n = BigInt(v ?? 0);
  } catch {
    // shown as 0
  }
  return (Number(n) / 1e18).toLocaleString("en-US", { maximumFractionDigits: digits });
}
