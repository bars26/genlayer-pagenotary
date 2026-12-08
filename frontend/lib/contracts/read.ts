import { LIST_LIMIT, type NotaryRecord, type Stats } from "./types";

/** One contract view call. Every PageNotary view the app uses returns a JSON string. */
export type ReadFn = (functionName: string, args: unknown[]) => Promise<string>;

export interface RecordsView {
  total: number;
  records: NotaryRecord[];
  stats: Stats;
}
export interface RecordView {
  record: NotaryRecord | null;
  total: number;
  /** Records of the same page and statement, newest first, one slice of at most 25. */
  history: NotaryRecord[];
}

/** The app's two reads, shared by the server route and the browser. Lists come in slices of at most 25. */
export async function readRecords(read: ReadFn, start: number): Promise<RecordsView> {
  const list = JSON.parse(await read("list_records", [start, LIST_LIMIT]));
  return { ...list, stats: JSON.parse(await read("stats", [])) };
}

export async function readRecord(read: ReadFn, id: number, start: number): Promise<RecordView> {
  const record: NotaryRecord | null = JSON.parse(await read("get_record", [id]));
  if (!record) return { record: null, total: 0, history: [] };
  const h = JSON.parse(await read("history", [id, start, LIST_LIMIT]));
  return { record, total: h.total, history: h.records };
}
