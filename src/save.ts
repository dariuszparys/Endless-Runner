export interface BoardEntry {
  id: string;
  score: number;
  meters: number;
  coins: number;
  echoes: number;
  at: string;
}

interface SaveData {
  best: number;
  muted: boolean;
  board: BoardEntry[];
  /** Finished the practice course. Optional so older saves still load. */
  onboarded: boolean;
}

const KEY = 'echo-run-save-v1';
const MAX_BOARD = 8;

const EMPTY: SaveData = { best: 0, muted: false, board: [], onboarded: false };

function clone(data: SaveData): SaveData {
  return {
    best: data.best,
    muted: data.muted,
    onboarded: data.onboarded,
    board: data.board.map((e) => ({ ...e })),
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(EMPTY);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const board = Array.isArray(parsed.board) ? parsed.board.filter(validEntry) : [];
    board.sort((a, b) => b.score - a.score);
    return {
      best: typeof parsed.best === 'number' ? parsed.best : board[0]?.score ?? 0,
      muted: !!parsed.muted,
      onboarded: parsed.onboarded === true,
      board: board.slice(0, MAX_BOARD),
    };
  } catch {
    return clone(EMPTY);
  }
}

function validEntry(value: unknown): value is BoardEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as BoardEntry;
  return typeof e.score === 'number' && typeof e.id === 'string';
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private mode and full disks should not break a run.
  }
}

export function isFreshVisit(): boolean {
  const save = loadSave();
  return save.best === 0 && save.board.length === 0 && !save.onboarded;
}

export function markOnboarded(): void {
  const save = loadSave();
  if (save.onboarded) return;
  save.onboarded = true;
  writeSave(save);
}

export function commitRun(run: {
  score: number;
  meters: number;
  coins: number;
  echoes: number;
}): { rank: number; isNewBest: boolean; runId: string; best: number } {
  const save = loadSave();
  const prevBest = save.best;
  const runId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `run-${Date.now()}`;
  const isNewBest = run.score > prevBest && run.score > 0;
  if (run.score > 0) {
    save.board.push({
      id: runId,
      score: run.score,
      meters: run.meters,
      coins: run.coins,
      echoes: run.echoes,
      at: new Date().toISOString(),
    });
    save.board.sort((a, b) => b.score - a.score);
    save.board = save.board.slice(0, MAX_BOARD);
    save.best = Math.max(save.best, run.score);
  }
  writeSave(save);
  const rank = save.board.findIndex((e) => e.id === runId) + 1;
  return { rank: rank > 0 ? rank : -1, isNewBest, runId, best: save.best };
}

export function setMuted(muted: boolean): void {
  const save = loadSave();
  save.muted = muted;
  writeSave(save);
}

export function clearBoard(): void {
  const save = loadSave();
  save.board = [];
  save.best = 0;
  writeSave(save);
}
