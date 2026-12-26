// Shaxmat qoidalari testlari. engine.js brauzerga bog'liq emas, shuning uchun to'g'ridan-to'g'ri import qilinadi.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../js/engine.js";

// Kichik yordamchi "o'yin": main.js dagi commitMove bilan bir xil tartibda yurish qiladi.
function newGame(pieces = null, turn = "w") {
  const g = {
    board: E.createInitialBoard(),
    turn,
    castling: E.createInitialCastling(),
    enPassant: null
  };
  if (pieces) {
    g.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const [sq, p] of Object.entries(pieces)) {
      const { row, col } = at(sq);
      g.board[row][col] = p;
    }
  }
  return g;
}
const at = (s) => ({ row: 8 - Number(s[1]), col: s.charCodeAt(0) - 97 });
const pieceAt = (g, s) => g.board[at(s).row][at(s).col];
const ctx = (g) => ({ castling: g.castling, enPassant: g.enPassant });
function legal(g, s) {
  const { row, col } = at(s);
  return E.getKingSafeMoves(g.board, row, col, ctx(g));
}
function play(g, from, to, promo = "Q") {
  const f = at(from);
  const t = at(to);
  const move = legal(g, from).find((m) => m.row === t.row && m.col === t.col);
  assert.ok(move, "noqonuniy yurish: " + from + to);
  const piece = g.board[f.row][f.col];
  g.board = E.applyMoveOnBoard(g.board, f, move, promo);
  g.castling = E.nextCastlingRights(g.castling, f, move, piece);
  g.enPassant = E.nextEnPassant(piece, f, move);
  g.turn = E.oppositeColor(g.turn);
}
const playAll = (g, moves) => moves.split(" ").forEach((m) => play(g, m.slice(0, 2), m.slice(2, 4)));
const status = (g) => E.evaluatePosition(g.board, g.turn, ctx(g));

test("boshlang'ich pozitsiya: 20 ta qonuniy yurish, o'yin davom etmoqda", () => {
  const g = newGame();
  let count = 0;
  for (let r = 0; r < 8; r += 1) for (let c = 0; c < 8; c += 1) {
    if (E.pieceColor(g.board[r][c]) === "w") count += E.getKingSafeMoves(g.board, r, c, ctx(g)).length;
  }
  assert.equal(count, 20);
  assert.equal(status(g).status, "ongoing");
});

test("qisqa rokirovka (O-O) va huquqlar yo'qolishi", () => {
  const g = newGame();
  playAll(g, "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1");
  assert.equal(pieceAt(g, "g1"), "wK");
  assert.equal(pieceAt(g, "f1"), "wR");
  assert.equal(pieceAt(g, "h1"), null);
  assert.equal(g.castling.wK, false);
  assert.equal(g.castling.wQ, false);
});

test("uzun rokirovka (O-O-O)", () => {
  const g = newGame({ e1: "wK", a1: "wR", h8: "bK" });
  play(g, "e1", "c1");
  assert.equal(pieceAt(g, "c1"), "wK");
  assert.equal(pieceAt(g, "d1"), "wR");
});

test("hujum ostidagi katakdan o'tib rokirovka qilinmaydi", () => {
  const g = newGame({ e1: "wK", h1: "wR", e8: "bK", f8: "bR" });
  assert.ok(!legal(g, "e1").some((m) => m.castle));
});

test("shoh ostida turganda rokirovka qilinmaydi", () => {
  const g = newGame({ e1: "wK", h1: "wR", a8: "bK", e7: "bR" });
  assert.ok(!legal(g, "e1").some((m) => m.castle));
});

test("rux yursa, o'sha tomondagi rokirovka huquqi yo'qoladi", () => {
  const g = newGame();
  playAll(g, "h2h4 a7a6 h1h2 a6a5 h2h1 a5a4");
  assert.equal(g.castling.wK, false);
  assert.equal(g.castling.wQ, true);
});

test("en passant: olish va olingan piyoda yo'qolishi", () => {
  const g = newGame();
  playAll(g, "e2e4 a7a6 e4e5 d7d5");
  play(g, "e5", "d6");
  assert.equal(pieceAt(g, "d6"), "wP");
  assert.equal(pieceAt(g, "d5"), null);
});

test("en passant faqat keyingi yurishda mumkin", () => {
  const g = newGame();
  playAll(g, "e2e4 a7a6 e4e5 d7d5 h2h3 h7h6");
  assert.ok(!legal(g, "e5").some((m) => m.col === 3));
});

test("pat (stalemate) aniqlanadi", () => {
  const g = newGame({ h8: "bK", f7: "wQ", g1: "wK" });
  play(g, "f7", "g6");
  assert.equal(status(g).status, "stalemate");
});

test("shox-mat (bolalar mati) aniqlanadi", () => {
  const g = newGame();
  playAll(g, "f2f3 e7e5 g2g4 d8h4");
  const s = status(g);
  assert.equal(s.status, "checkmate");
  assert.equal(s.winner, "b");
  assert.equal(s.checks.length, 1);
});

test("figura yetishmasligi: shoh + ot va shohga qarshi — durang", () => {
  const g = newGame({ h8: "bK", a1: "wK", c2: "bR", b4: "wN" });
  play(g, "b4", "c2");
  assert.equal(status(g).status, "insufficient");
});

test("piyoda bor bo'lsa, o'yin davom etadi", () => {
  const g = newGame({ h8: "bK", a1: "wK", b2: "wN", c3: "bP" });
  play(g, "a1", "a2");
  play(g, "c3", "c2");
  assert.equal(status(g).status, "ongoing");
});

test("piyodani otga aylantirish (underpromotion)", () => {
  const g = newGame({ a7: "wP", h1: "wK", h3: "bK" });
  play(g, "a7", "a8", "N");
  assert.equal(pieceAt(g, "a8"), "wN");
});

test("aylantirish tanlovi kataklari: oq pastga, qora yuqoriga", () => {
  const w = E.getPromotionOptions({ to: { row: 0, col: 0 }, color: "w" });
  assert.deepEqual(w.map((o) => o.row), [0, 1, 2, 3]);
  assert.equal(w[0].piece, "wQ");
  const b = E.getPromotionOptions({ to: { row: 7, col: 3 }, color: "b" });
  assert.deepEqual(b.map((o) => o.row), [7, 6, 5, 4]);
  assert.equal(b[3].piece, "bN");
});

test("o'z shohini ochib qo'yadigan yurish taqiqlanadi (bog'langan figura)", () => {
  const g = newGame({ e1: "wK", e2: "wB", e8: "bR", a8: "bK" });
  assert.equal(legal(g, "e2").length, 0);
});

// Pozitsiya kalitlari va 50 yurish hisobini ham yuritadigan "o'yin".
function track(g) {
  g.history = [E.positionKey(g.board, g.turn, ctx(g))];
  g.halfmoves = 0;
  return g;
}
function playTracked(g, moves) {
  moves.split(" ").forEach((m) => {
    const from = at(m.slice(0, 2));
    const to = at(m.slice(2, 4));
    g.halfmoves = E.nextHalfmoves(g.halfmoves, g.board, from, to);
    play(g, m.slice(0, 2), m.slice(2, 4));
    g.history.push(E.positionKey(g.board, g.turn, ctx(g)));
  });
}
const fullStatus = (g) => E.evaluatePosition(g.board, g.turn, ctx(g), {
  repetitions: E.countRepetitions(g.history), halfmoves: g.halfmoves
}).status;

test("uch karra takror: otlar oldinga-orqaga — uchinchi marta durang", () => {
  const g = track(newGame());
  playTracked(g, "g1f3 g8f6 f3g1 f6g8");
  assert.equal(fullStatus(g), "ongoing");
  playTracked(g, "g1f3 g8f6 f3g1");
  assert.equal(fullStatus(g), "ongoing");
  playTracked(g, "f6g8");
  assert.equal(fullStatus(g), "repetition");
});

test("takror: rokirovka huquqi yo'qolgan bo'lsa, bu boshqa pozitsiya", () => {
  const g = track(newGame({ e1: "wK", h1: "wR", a2: "wP", e8: "bK", a7: "bP" }));
  g.castling = { wK: true, wQ: false, bK: false, bQ: false };
  g.history = [E.positionKey(g.board, g.turn, ctx(g))];
  playTracked(g, "h1h2 e8d8 h2h1 d8e8 h1h2 e8d8 h2h1 d8e8");
  assert.equal(E.countRepetitions(g.history), 2, "boshlang'ich holatda huquq bor edi");
  assert.equal(fullStatus(g), "ongoing");
});

test("takror: en passant faqat haqiqatan olib bo'lsa farq qiladi", () => {
  const g = newGame();
  play(g, "e2", "e4");
  const noCapture = E.positionKey(g.board, g.turn, ctx(g));
  assert.equal(noCapture, E.positionKey(g.board, g.turn, { castling: g.castling, enPassant: null }));
  const h = newGame();
  playAll(h, "e2e4 a7a6 e4e5 d7d5");
  assert.notEqual(E.positionKey(h.board, h.turn, ctx(h)), E.positionKey(h.board, h.turn, { castling: h.castling, enPassant: null }));
});

test("50 yurish: 100 yarim yurishda durang, piyoda yurishi va olish hisobni noldan boshlaydi", () => {
  const g = newGame({ e1: "wK", a1: "wR", e8: "bK" });
  const at100 = (halfmoves) => E.evaluatePosition(g.board, "w", ctx(g), { halfmoves }).status;
  assert.equal(at100(99), "ongoing");
  assert.equal(at100(100), "fifty");
  const b = newGame().board;
  assert.equal(E.nextHalfmoves(7, b, at("g1"), at("f3")), 8);
  assert.equal(E.nextHalfmoves(7, b, at("e2"), at("e4")), 0);
  assert.equal(E.nextHalfmoves(7, b, at("a1"), at("a7")), 0);
});

test("mat 50 yurish qoidasidan ustun", () => {
  const g = newGame();
  playAll(g, "f2f3 e7e5 g2g4 d8h4");
  assert.equal(E.evaluatePosition(g.board, g.turn, ctx(g), { repetitions: 3, halfmoves: 100 }).status, "checkmate");
});
