// Stockfish bilan gaplashish uchun toza funksiyalar: darajalar, yurish <-> UCI satri ("e2e4", "e7e8q"),
// "position" buyrug'i va "bestmove" javobini o'qish. Brauzerga bog'liq emas — tests/uci.test.js.
import { getKingSafeMoves, isPromotionMove, pieceColor } from "../engine.js";

const FILES = "abcdefgh";
const UCI_RE = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/;

// Satr ko'rinishi to'g'rimi ("e2e4", "e7e8q")? Yurishning qonuniyligini uciToMove tekshiradi.
export function isUci(text) {
  return typeof text === "string" && UCI_RE.test(text);
}

// Har daraja: Stockfish "Skill Level" (0..20) va bitta yurish uchun o'ylash vaqti (ms).
export const LEVELS = [
  { skill: 0, movetime: 100 },
  { skill: 5, movetime: 200 },
  { skill: 10, movetime: 400 },
  { skill: 15, movetime: 700 },
  { skill: 20, movetime: 1000 }
];

export function clampLevel(level) {
  const n = Math.round(Number(level));
  if (!Number.isFinite(n)) return 1;
  return Math.min(LEVELS.length, Math.max(1, n));
}

export function levelOptions(level) {
  return LEVELS[clampLevel(level) - 1];
}

export function squareName({ row, col }) {
  return FILES[col] + String(8 - row);
}

export function parseSquare(name) {
  return { row: 8 - Number(name[1]), col: FILES.indexOf(name[0]) };
}

// promoType — "Q" | "R" | "B" | "N" faqat piyoda aylanayotganda, aks holda null.
export function moveToUci(from, to, promoType = null) {
  return squareName(from) + squareName(to) + (promoType ? promoType.toLowerCase() : "");
}

// UCI satrini joriy pozitsiyadagi qonuniy yurishga aylantiradi; mos kelmasa — null.
// Natija: { from, to, promoType } — "to" engine.js dagi yurish obyekti (castle / enPassant belgilari bilan).
export function uciToMove(board, ctx, uci, turn) {
  const m = UCI_RE.exec(String(uci == null ? "" : uci));
  if (!m) return null;
  const from = parseSquare(m[1]);
  const target = parseSquare(m[2]);
  const piece = board[from.row][from.col];
  if (!piece || pieceColor(piece) !== turn) return null;
  const to = getKingSafeMoves(board, from.row, from.col, ctx)
    .find((t) => t.row === target.row && t.col === target.col);
  if (!to) return null;
  const promotes = isPromotionMove(piece, to);
  if (promotes !== Boolean(m[3])) return null;
  return { from, to, promoType: promotes ? m[3].toUpperCase() : null };
}

export function positionCommand(moves) {
  return moves.length ? "position startpos moves " + moves.join(" ") : "position startpos";
}

// "bestmove e2e4 ponder e7e5" -> "e2e4"; "bestmove (none)" yoki boshqa satr -> null.
export function parseBestMove(line) {
  const m = /^bestmove\s+([a-h][1-8][a-h][1-8][qrbn]?)(?:\s|$)/.exec(String(line || "").trim());
  return m ? m[1] : null;
}
