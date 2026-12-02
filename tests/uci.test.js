// Stockfish bilan gaplashish uchun toza funksiyalar testlari.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createInitialBoard, createInitialCastling } from "../js/engine.js";
import {
  LEVELS, clampLevel, levelOptions, squareName, parseSquare,
  moveToUci, uciToMove, positionCommand, parseBestMove
} from "../js/ai/uci.js";

const NO_CASTLING = { wK: false, wQ: false, bK: false, bQ: false };
const start = () => ({ board: createInitialBoard(), ctx: { castling: createInitialCastling(), enPassant: null } });
const empty = () => Array.from({ length: 8 }, () => Array(8).fill(null));
function put(board, name, piece) {
  const p = parseSquare(name);
  board[p.row][p.col] = piece;
}

test("katak nomlari: a8 = {0,0}, h1 = {7,7}, e2 = {6,4}", () => {
  assert.equal(squareName({ row: 0, col: 0 }), "a8");
  assert.equal(squareName({ row: 7, col: 7 }), "h1");
  assert.deepEqual(parseSquare("e2"), { row: 6, col: 4 });
});

test("darajalar: 5 ta, chegaradan tashqari qiymat qisiladi", () => {
  assert.equal(LEVELS.length, 5);
  assert.deepEqual(levelOptions(1), { skill: 0, movetime: 100 });
  assert.deepEqual(levelOptions(3), { skill: 10, movetime: 400 });
  assert.deepEqual(levelOptions(5), { skill: 20, movetime: 1000 });
  assert.equal(clampLevel(0), 1);
  assert.equal(clampLevel(9), 5);
  assert.equal(clampLevel("abc"), 1);
  assert.equal(clampLevel("4"), 4);
});

test("moveToUci: oddiy yurish va aylantirish", () => {
  assert.equal(moveToUci(parseSquare("e2"), parseSquare("e4")), "e2e4");
  assert.equal(moveToUci(parseSquare("e7"), parseSquare("e8"), "N"), "e7e8n");
});

test("uciToMove: qonuniy yurish engine.js obyektiga aylanadi", () => {
  const { board, ctx } = start();
  const mv = uciToMove(board, ctx, "g1f3", "w");
  assert.deepEqual(mv.from, parseSquare("g1"));
  assert.equal(mv.to.row, 5);
  assert.equal(mv.to.col, 5);
  assert.equal(mv.promoType, null);
});

test("uciToMove: navbatsiz rang, noqonuniy va buzuq satrlar rad etiladi", () => {
  const { board, ctx } = start();
  assert.equal(uciToMove(board, ctx, "e7e5", "w"), null);
  assert.equal(uciToMove(board, ctx, "e2e5", "w"), null);
  assert.equal(uciToMove(board, ctx, "e3e4", "w"), null);
  assert.equal(uciToMove(board, ctx, "z9z9", "w"), null);
  assert.equal(uciToMove(board, ctx, "", "w"), null);
  assert.equal(uciToMove(board, ctx, null, "w"), null);
});

test("uciToMove: rokirovka va en passant belgilari saqlanadi", () => {
  const b1 = empty();
  put(b1, "e1", "wK"); put(b1, "h1", "wR"); put(b1, "e8", "bK");
  const castle = uciToMove(b1, { castling: { ...NO_CASTLING, wK: true }, enPassant: null }, "e1g1", "w");
  assert.equal(castle.to.castle, "K");

  const b2 = empty();
  put(b2, "e1", "wK"); put(b2, "e8", "bK"); put(b2, "e5", "wP"); put(b2, "d5", "bP");
  const ep = uciToMove(b2, { castling: NO_CASTLING, enPassant: parseSquare("d6") }, "e5d6", "w");
  assert.equal(ep.to.enPassant, true);
});

test("uciToMove: aylantirishda harf shart, oddiy yurishda harf taqiqlangan", () => {
  const board = empty();
  put(board, "a1", "wK"); put(board, "h8", "bK"); put(board, "b7", "wP");
  const ctx = { castling: NO_CASTLING, enPassant: null };
  assert.equal(uciToMove(board, ctx, "b7b8q", "w").promoType, "Q");
  assert.equal(uciToMove(board, ctx, "b7b8n", "w").promoType, "N");
  assert.equal(uciToMove(board, ctx, "b7b8", "w"), null);
  assert.equal(uciToMove(board, ctx, "a1a2q", "w"), null);
});

test("positionCommand va parseBestMove", () => {
  assert.equal(positionCommand([]), "position startpos");
  assert.equal(positionCommand(["e2e4", "e7e5"]), "position startpos moves e2e4 e7e5");
  assert.equal(parseBestMove("bestmove e2e4 ponder e7e5"), "e2e4");
  assert.equal(parseBestMove("bestmove a7a8q"), "a7a8q");
  assert.equal(parseBestMove("bestmove (none)"), null);
  assert.equal(parseBestMove("info depth 3"), null);
});
