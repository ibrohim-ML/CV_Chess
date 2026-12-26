import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PROTOCOL_VERSION, ROOM_ALPHABET, MAX_MESSAGE_CHARS, MAX_PLIES,
  makeRoomCode, makeToken, normalizeRoomCode, peerIdFor, inviteUrl, readJoinCode,
  msg, encode, decode,
  packHand, unpackHand, orientPoint,
  replayMoves, applyUci, initialPosition, moverOf, checkIncomingMove, reconcile
} from "../js/net/protocol.js";
import { poseToBoard } from "../js/handShadow.js";

// ---------- Xona kodi va havola ----------
test("xona kodi: 6 belgi, faqat ruxsat etilgan alifbodan", () => {
  for (let i = 0; i < 50; i += 1) {
    const code = makeRoomCode();
    assert.match(code, /^[A-Z2-9]{6}$/);
    assert.ok([...code].every((ch) => ROOM_ALPHABET.includes(ch)), code);
  }
  assert.ok(!/[ILO01]/.test(ROOM_ALPHABET));
  assert.equal(makeRoomCode(() => 0), "AAAAAA");
  assert.equal(makeRoomCode(() => 0.9999), "999999");
});

test("token: 16 ta kichik harf/raqam", () => {
  assert.match(makeToken(), /^[a-z0-9]{16}$/);
});

test("kodni tozalash: kichik harf, bo'sh joy, chiziqcha; yaroqsizi null", () => {
  assert.equal(normalizeRoomCode(" k7q-2xm "), "K7Q2XM");
  assert.equal(normalizeRoomCode("K7Q2X"), null);
  assert.equal(normalizeRoomCode("K7Q2XO"), null, "O alifboda yo'q");
  assert.equal(normalizeRoomCode(null), null);
});

test("taklif havolasi va undan kodni o'qish", () => {
  assert.equal(peerIdFor("K7Q2XM"), "cvchess-K7Q2XM");
  const link = inviteUrl("https://ibrohim-ml.github.io/CV_Chess/?x=1#top", "K7Q2XM");
  assert.equal(link, "https://ibrohim-ml.github.io/CV_Chess/?join=K7Q2XM");
  assert.equal(inviteUrl("http://localhost:8002/", "AAAAAA"), "http://localhost:8002/?join=AAAAAA");
  assert.equal(readJoinCode("?join=k7q2xm"), "K7Q2XM");
  assert.equal(readJoinCode("?join=bad"), null);
  assert.equal(readJoinCode(""), null);
});

// ---------- Xabarlar ----------
const roundTrip = (m) => decode(encode(m));

test("har bir xabar turi kodlanib, o'zgarmay o'qiladi", () => {
  const lm = Array.from({ length: 42 }, (_, i) => i * 6);
  const all = [
    msg.hello("abcdefgh12345678"),
    msg.start("b", 1, ["e2e4", "e7e5"], null),
    msg.start("w", 3, [], "b"),
    msg.move("e7e8q", 41),
    msg.hand(0.25, 0.75, lm, "e2"),
    msg.hand(0, 1, null, null),
    msg.noHand(),
    msg.resign(),
    msg.rematch(),
    msg.sync(["e2e4"]),
    msg.sync(null),
    msg.full(),
    msg.ping(123.5),
    msg.pong(123.5)
  ];
  all.forEach((m) => assert.deepEqual(roundTrip(m), { ok: true, msg: m }, m.t));
});

test("buzuq xabarlar rad etiladi", () => {
  const bad = (raw, reason) => assert.deepEqual(decode(raw), { ok: false, reason }, raw);
  bad(42, "size");
  bad("x".repeat(MAX_MESSAGE_CHARS + 1), "size");
  bad("{nope", "json");
  bad("[1,2]", "shape");
  bad("null", "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION - 1, t: "hello", app: "cvchess", token: "abcdefgh" }), "version");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "chat", text: "salom" }), "type");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "__proto__" }), "type");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "hello", app: "other", token: "abcdefgh" }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "hello", app: "cvchess", token: "A!" }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "start", hostColor: "x", game: 1, moves: [] }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "start", hostColor: "w", game: 0, moves: [] }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "start", hostColor: "w", game: 1, moves: ["e2e9"] }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "start", hostColor: "w", game: 1, moves: Array(MAX_PLIES + 1).fill("e2e4") }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "move", uci: "e2e4", ply: 0 }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "move", uci: "e2e4", ply: 1.5 }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "move", uci: "E2E4", ply: 1 }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "hand", x: 1.2, y: 0.5, lm: null, g: null }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "hand", x: 0.5, y: 0.5, lm: [1, 2, 3], g: null }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "hand", x: 0.5, y: 0.5, lm: Array(42).fill(256), g: null }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "hand", x: 0.5, y: 0.5, lm: null, g: "z9" }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "sync", moves: "e2e4" }), "shape");
  bad(JSON.stringify({ v: PROTOCOL_VERSION, t: "ping", ts: "now" }), "shape");
});

test("ortiqcha maydonlar tashlanadi", () => {
  const r = decode(JSON.stringify({ v: PROTOCOL_VERSION, t: "move", uci: "e2e4", ply: 1, evil: "<script>" }));
  assert.deepEqual(r, { ok: true, msg: { v: PROTOCOL_VERSION, t: "move", uci: "e2e4", ply: 1 } });
});

test("eng uzun o'yin ham 8 KB ga sig'adi", () => {
  const raw = encode(msg.start("w", 9999, Array(MAX_PLIES).fill("e7e8q"), null));
  assert.ok(raw.length <= MAX_MESSAGE_CHARS, String(raw.length));
});

// ---------- Qo'l skeleti ----------
// tests/helpers/browser-stub.js dagi hand() bilan bir xil soxta qo'l.
function fakeHand(cx, cy, gap) {
  const lm = Array.from({ length: 21 }, () => ({ x: cx, y: cy + 0.1, z: 0 }));
  lm[0] = { x: cx, y: cy + 0.25, z: 0 };
  lm[9] = { x: cx, y: cy + 0.05, z: 0 };
  lm[4] = { x: cx - gap / 2 / (640 / 480), y: cy, z: 0 };
  lm[8] = { x: cx + gap / 2 / (640 / 480), y: cy, z: 0 };
  return lm;
}

test("qo'l siqiladi va ochiladi: kaft 1 birlik, chimchish markazi 0 da, ko'zgulangan", () => {
  const packed = packHand(fakeHand(0.4, 0.5, 0.1));
  assert.equal(packed.length, 42);
  assert.ok(packed.every((n) => Number.isInteger(n) && n >= 0 && n <= 255));
  const pts = unpackHand(packed);
  assert.equal(pts.length, 21);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.04, a + " ~ " + b);
  near(Math.hypot(pts[0].x - pts[9].x, pts[0].y - pts[9].y), 1);   // kaft uzunligi
  near((pts[4].x + pts[8].x) / 2, 0);
  near((pts[4].y + pts[8].y) / 2, 0);
  near(pts[0].y, 1.25);                                             // bilak pastda
  assert.ok(pts[4].x > pts[8].x, "kamerada chapdagi bosh barmoq ekranda o'ngda");
  assert.equal(packHand(fakeHand(0.5, 0.5, 0.1).map(() => ({ x: 0.5, y: 0.5 }))), null);
});

test("ochilgan qo'l poseToBoard bilan chiziladi: 180° aylantirilganda chimchish markazi joyida", () => {
  const pts = unpackHand(packHand(fakeHand(0.5, 0.5, 0.1)));
  const board = poseToBoard(pts, 300, 200, 100, true);
  const mx = (board[4].x + board[8].x) / 2;
  const my = (board[4].y + board[8].y) / 2;
  assert.ok(Math.abs(mx - 300) < 1 && Math.abs(my - 200) < 1);
  assert.ok(board[0].y < 200, "aylantirilgan qo'lning bilagi yuqorida — do'st qarshi tomonda");
});

test("taxta nuqtasi: qora tomonda aylantiriladi, ikki marta qo'llansa asliga qaytadi", () => {
  assert.deepEqual(orientPoint(0.2, 0.9, "w"), { x: 0.2, y: 0.9 });
  const p = orientPoint(0.25, 0.75, "b");
  assert.deepEqual(p, { x: 0.75, y: 0.25 });
  assert.deepEqual(orientPoint(p.x, p.y, "b"), { x: 0.25, y: 0.75 });
});

// ---------- Pozitsiya ----------
const at = (pos, s) => pos.board[8 - Number(s[1])][s.charCodeAt(0) - 97];

test("yurishlarni qayta o'ynash: rokirovka, en passant, promotion", () => {
  const castle = replayMoves(["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "e1g1"]);
  assert.equal(at(castle, "g1"), "wK");
  assert.equal(at(castle, "f1"), "wR");
  assert.equal(castle.turn, "b");
  assert.equal(castle.castling.wK, false);
  assert.equal(castle.castling.wQ, false);
  assert.equal(castle.castling.bK, true);

  const ep = replayMoves(["e2e4", "a7a6", "e4e5", "d7d5", "e5d6"]);
  assert.equal(at(ep, "d6"), "wP");
  assert.equal(at(ep, "d5"), null);

  const promo = replayMoves(["h2h4", "g7g5", "h4g5", "h7h6", "g5h6", "g8f6", "h6h7", "f6g8", "h7g8n"]);
  assert.equal(at(promo, "g8"), "wN");
  assert.equal(promo.moves.length, 9);
});

test("noqonuniy ro'yxat — null; bo'sh ro'yxat — boshlang'ich pozitsiya", () => {
  assert.equal(replayMoves(["e2e5"]), null);
  assert.equal(replayMoves(["e2e4", "e2e4"]), null);
  const start = replayMoves([]);
  assert.deepEqual(start, initialPosition());
  assert.equal(applyUci(start, "e7e5"), null, "navbat oqda");
});

test("kim yuradi: toq ply — oq, juft — qora", () => {
  assert.equal(moverOf(1), "w");
  assert.equal(moverOf(2), "b");
});

test("do'st yurishi: navbat, ply va qonuniylik tekshiriladi", () => {
  const pos = replayMoves(["e2e4"]);           // qoraning navbati
  const ok = checkIncomingMove(pos, msg.move("e7e5", 2), "w");
  assert.equal(ok.action, "apply");
  assert.deepEqual(ok.move.from, { row: 1, col: 4 });
  assert.equal(checkIncomingMove(pos, msg.move("e2e4", 1), "w").action, "duplicate");
  assert.equal(checkIncomingMove(pos, msg.move("e7e5", 3), "w").action, "sync", "ply mos emas");
  assert.equal(checkIncomingMove(pos, msg.move("e7e4", 2), "w").action, "sync", "noqonuniy");
  assert.equal(checkIncomingMove(pos, msg.move("e7e5", 2), "b").action, "sync", "mening navbatim");
});

test("qayta ulanish: yetib bormagan o'z yurishimiz qayta yuboriladi", () => {
  assert.deepEqual(reconcile(["e2e4", "e7e5"], ["e2e4"], "b"), { resend: "e7e5" });
  assert.deepEqual(reconcile(["e2e4", "e7e5"], ["e2e4"], "w"), { resend: null }, "do'stning yurishi emas");
  assert.deepEqual(reconcile(["e2e4"], ["e2e4", "e7e5"], "w"), { resend: null });
  assert.deepEqual(reconcile(["d2d4", "e7e5"], ["e2e4"], "b"), { resend: null }, "tarix boshqacha");
  assert.deepEqual(reconcile(["e2e4"], ["e2e4"], "w"), { resend: null });
});

test("replayMoves: takror tarixi va 50 yurish hisobi yurishlar bilan birga tiklanadi", () => {
  const pos = replayMoves(["e2e4", "e7e5", "g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1", "f6g8"]);
  assert.equal(pos.halfmoves, 8);
  assert.equal(pos.history.length, 11);
  assert.equal(pos.history.filter((k) => k === pos.history.at(-1)).length, 3);
});
