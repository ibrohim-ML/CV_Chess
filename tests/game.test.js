// O'yin oqimi testlari: main.js ni soxta brauzerda ishga tushirib, kamera kadrlarini qo'lda yuboramiz.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { loadGame, clock, hand, OPEN, CLOSED, BOARD_PX } from "./helpers/browser-stub.js";

let G;
before(async () => { G = await loadGame(); });

const sq = (s) => ({ row: 8 - Number(s[1]), col: s.charCodeAt(0) - 97 });
const pieceAt = (s) => G.state.board[sq(s).row][sq(s).col];

// Bir kishilik rejim: taxta koordinatasi [0..1] -> kamera koordinatasi (ko'zgu, diapazon 0.62).
const soloCam = (nx, ny) => [0.5 + (0.5 - nx) * 0.62, 0.5 + (ny - 0.5) * 0.62];
const center = (s) => { const p = sq(s); return [(p.col + 0.5) / 8, (p.row + 0.5) / 8]; };

function frame(hands, dt = 33) {
  clock.now += dt;
  G.onHandResults({
    multiHandLandmarks: hands.map((h) => h.lm),
    multiHandedness: hands.map((h) => ({ label: h.label, score: 0.9 }))
  });
  G.state.tracking = G.activeTracker();
  G.updateCursorAndHover(clock.now);
  G.updateInteractionTransitions();
  G.drawHandShadows();
}
const solo = (x, y, gap) => frame([{ lm: hand(x, y, gap) }]);
function hold(x, y, gap, n) { for (let i = 0; i < n; i += 1) solo(x, y, gap); }

function soloMove(from, to) {
  let [x, y] = soloCam(...center(from));
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  [x, y] = soloCam(...center(to));
  hold(x, y, CLOSED, 15);
  hold(x, y, OPEN, 2);
}

function freshSolo() {
  clock.now += 5000;
  G.setMode(1);
  G.resetGame();
}

test("qo'l bilan e2-e4 va e7-e5 yurish", () => {
  freshSolo();
  soloMove("e2", "e4");
  assert.equal(pieceAt("e4"), "wP");
  assert.equal(pieceAt("e2"), null);
  assert.equal(G.state.turn, "b");
  soloMove("e7", "e5");
  assert.equal(pieceAt("e5"), "bP");
});

test("chimchish gisterezisi: oraliqda holat saqlanadi, qo'yib yuborish 2 kadrda tasdiqlanadi", () => {
  freshSolo();
  hold(0.5, 0.5, OPEN, 3);
  const t = G.trackers.solo;
  assert.equal(t.pinch, false);
  solo(0.5, 0.5, 0.03);              // nisbat 0.15
  assert.equal(t.pinch, true);
  solo(0.5, 0.5, 0.06);              // 0.30 — oraliq
  assert.equal(t.pinch, true);
  solo(0.5, 0.5, 0.09);              // 0.45 — 1-kadr
  assert.equal(t.pinch, true);
  solo(0.5, 0.5, 0.09);              // 2-kadr
  assert.equal(t.pinch, false);
});

test("chimchish qo'l uzoqligiga bog'liq emas (kichik kaft)", () => {
  freshSolo();
  const far = (gap) => {
    const lm = hand(0.5, 0.5, gap);
    lm[0] = { x: 0.5, y: 0.6, z: 0 };   // kaft 0.1 — qo'l ikki baravar uzoqda
    lm[9] = { x: 0.5, y: 0.5, z: 0 };
    frame([{ lm }]);
  };
  far(0.03);                          // nisbat 0.3 — chimchish emas
  assert.equal(G.trackers.solo.pinch, false);
  far(0.015);                         // nisbat 0.15
  assert.equal(G.trackers.solo.pinch, true);
});

test("chimchilaganda kursor joyidan qimirlamaydi", () => {
  freshSolo();
  hold(0.4, 0.4, OPEN, 30);
  const { smoothX, smoothY } = G.trackers.solo;
  hold(0.4, 0.4, CLOSED, 5);
  assert.ok(Math.hypot(G.trackers.solo.smoothX - smoothX, G.trackers.solo.smoothY - smoothY) < 1);
});

test("filtr titrashni kamaytiradi va tez harakatda ortda qolmaydi", () => {
  freshSolo();
  hold(0.4, 0.4, OPEN, 30);
  const base = G.trackers.solo.smoothX;
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
  let maxDev = 0;
  for (let i = 0; i < 60; i += 1) {
    solo(0.4 + rnd() * 0.004, 0.4 + rnd() * 0.004, OPEN);
    if (i > 20) maxDev = Math.max(maxDev, Math.abs(G.trackers.solo.smoothX - base));
  }
  const rawHalfJitter = (0.004 / 0.62 * BOARD_PX) / 2;
  assert.ok(maxDev < rawHalfJitter * 1.2, "titrash: " + maxDev.toFixed(2));
  hold(0.6, 0.4, OPEN, 6);
  const target = (1 - (0.6 - 0.19) / 0.62) * BOARD_PX;
  assert.ok(Math.abs(G.trackers.solo.smoothX - target) < 20);
});

test("qo'l 0.5 s yo'qolsa figura tushmaydi, 0.8 s yo'qolsa bekor qilinadi", () => {
  freshSolo();
  let [x, y] = soloCam(...center("e2"));
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  assert.ok(G.state.drag.active);
  frame([], 500);
  assert.ok(G.state.drag.active, "0.5 s dan keyin ham ushlab turibdi");
  [x, y] = soloCam(...center("e4"));
  hold(x, y, CLOSED, 15);
  hold(x, y, OPEN, 2);
  assert.equal(pieceAt("e4"), "wP");

  [x, y] = soloCam(...center("e7"));
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  assert.ok(G.state.drag.active);
  frame([], 800);
  assert.ok(!G.state.drag.active);
  assert.equal(pieceAt("e7"), "bP");
});

test("magnit: katak chetida qo'yilsa yaqindagi qonuniy katakka tushadi", () => {
  freshSolo();
  let [x, y] = soloCam(...center("g1"));
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  [x, y] = soloCam(6.08 / 8, 5.5 / 8);   // g3 ichida, f3 chegarasiga 0.08 katak
  hold(x, y, CLOSED, 20);
  assert.deepEqual(G.state.hoveredSquare, sq("f3"));
  hold(x, y, OPEN, 2);
  assert.equal(pieceAt("f3"), "wN");
});

test("magnit uzoqdan tortmaydi: noqonuniy joyga qo'yilsa figura qaytadi", () => {
  freshSolo();
  soloMove("e2", "e4");
  let [x, y] = soloCam(...center("d7"));
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  [x, y] = soloCam(...center("b4"));
  hold(x, y, CLOSED, 20);
  hold(x, y, OPEN, 2);
  assert.equal(pieceAt("d7"), "bP");
  assert.equal(G.state.turn, "b");
});

test("figura barmoqlar ochila boshlagan joyga qo'yiladi", () => {
  freshSolo();
  soloMove("e2", "e4");
  let [x, y] = soloCam(...center("d7"));
  hold(x, y, OPEN, 10);
  solo(x, y, CLOSED);
  [x, y] = soloCam(3.5 / 8, 3.6 / 8);    // d5 ichida
  hold(x, y, CLOSED, 25);
  const [x2, y2] = soloCam(3.5 / 8, 4.4 / 8); // ochilayotganda d4 ga siljiydi
  hold(x2, y2, OPEN, 2);
  assert.equal(pieceAt("d5"), "bP");
  assert.equal(pieceAt("d4"), null);
});

test("mat bo'lganda o'yin tugaydi va matn to'g'ri", () => {
  freshSolo();
  ["f2f3", "e7e5", "g2g4", "d8h4"].forEach((m) => {
    const f = sq(m.slice(0, 2));
    const t = sq(m.slice(2));
    const mv = G.getLegalMoves(f.row, f.col).find((x) => x.row === t.row && x.col === t.col);
    G.commitMove(f, mv);
  });
  assert.ok(G.state.gameOver);
  assert.match(G.state.gameOverText, /Shox-mat/);
  assert.match(G.state.gameOverText, /Qora g‘alaba/);
  G.resetGame();
  assert.ok(!G.state.gameOver);
  assert.equal(G.state.turn, "w");
  assert.equal(pieceAt("e1"), "wK");
});

test("yurishlar UCI ro'yxatida yig'iladi, aylantirish harf bilan, yangi o'yinda tozalanadi", () => {
  freshSolo();
  soloMove("e2", "e4");
  soloMove("e7", "e5");
  assert.deepEqual(G.state.moves, ["e2e4", "e7e5"]);

  const empty = Array.from({ length: 8 }, () => Array(8).fill(null));
  empty[7][0] = "wK"; empty[0][7] = "bK"; empty[1][1] = "wP";   // a1, h8, b7
  G.state.board = empty;
  G.state.turn = "w";
  G.state.castling = { wK: false, wQ: false, bK: false, bQ: false };
  const to = G.getLegalMoves(1, 1).find((m) => m.row === 0 && m.col === 1);
  G.commitMove({ row: 1, col: 1 }, to, "N");
  assert.equal(G.state.moves.at(-1), "b7b8n");

  G.resetGame();
  assert.deepEqual(G.state.moves, []);
});

// Taxta aylantirilganda katakning ekrandagi markazi (taxta [0..1] koordinatasida).
const centerFlipped = (s) => { const p = sq(s); return [(7 - p.col + 0.5) / 8, (7 - p.row + 0.5) / 8]; };

function soloMoveAt(centerFn, from, to) {
  let [x, y] = soloCam(...centerFn(from));
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  [x, y] = soloCam(...centerFn(to));
  hold(x, y, CLOSED, 15);
  hold(x, y, OPEN, 2);
}

test("aylantirilgan taxta: ekrandagi joy to'g'ri katakka mos keladi", () => {
  freshSolo();
  G.setOrientation("b");
  assert.equal(G.state.orientation, "b");
  soloMoveAt(centerFlipped, "e2", "e4");
  assert.equal(pieceAt("e4"), "wP");
  soloMoveAt(centerFlipped, "g8", "f6");
  assert.equal(pieceAt("f6"), "bN");
  G.setOrientation("w");
  soloMove("d2", "d4");
  assert.equal(pieceAt("d4"), "wP");
});

test("rokirovkada rux sirpanishi rejalashtiriladi va chizilgach tozalanadi", () => {
  freshSolo();
  ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6"].forEach((m) => {
    const f = sq(m.slice(0, 2));
    const t = sq(m.slice(2));
    G.commitMove(f, G.getLegalMoves(f.row, f.col).find((x) => x.row === t.row && x.col === t.col));
  });
  const king = sq("e1");
  const castle = G.getLegalMoves(king.row, king.col).find((x) => x.castle === "K");
  G.commitMove(king, castle);
  assert.deepEqual(G.state.slide, { from: sq("h1"), to: sq("f1") });
  G.renderBoard();
  assert.equal(G.state.slide, null);
  assert.equal(pieceAt("f1"), "wR");
});

// ---------- Ikki kishilik rejim ----------
const R = "Left";  // odamning o'ng qo'li (kadr ko'zgulanmagani uchun MediaPipe "Left" deydi)
const L = "Right";
const duoCam = (color, nx, ny) => [({ w: 0.25, b: 0.75 })[color] + (0.5 - nx) * 0.40, 0.5 + (ny - 0.5) * 0.62];

test("ikki kishi: har bir o'yinchi o'z qo'li bilan, faqat o'z navbatida yuradi", () => {
  clock.now += 5000;
  G.resetGame();
  G.setMode(2);
  assert.equal(G.activeTracker(), G.trackers.w);
  let [wx, wy] = duoCam("w", ...center("e2"));
  let [bx, by] = duoCam("b", ...center("e7"));
  const both = (wg, bg) => frame([{ lm: hand(wx, wy, wg), label: R }, { lm: hand(bx, by, bg), label: L }]);
  for (let i = 0; i < 20; i += 1) both(OPEN, OPEN);
  assert.deepEqual(G.trackers.w.hovered, sq("e2"));
  assert.deepEqual(G.trackers.b.hovered, sq("e7"));

  both(OPEN, CLOSED);                         // qora navbatsiz chimchiladi
  assert.ok(!G.state.drag.active);
  both(OPEN, OPEN); both(OPEN, OPEN);

  both(CLOSED, OPEN);
  assert.equal(G.state.drag.piece, "wP");
  [wx, wy] = duoCam("w", ...center("e4"));
  for (let i = 0; i < 15; i += 1) both(CLOSED, OPEN);
  both(OPEN, OPEN); both(OPEN, OPEN);
  assert.equal(pieceAt("e4"), "wP");
  both(OPEN, OPEN);
  assert.equal(G.activeTracker(), G.trackers.b);

  both(OPEN, CLOSED);
  assert.equal(G.state.drag.piece, "bP");
  [bx, by] = duoCam("b", ...center("e5"));
  for (let i = 0; i < 15; i += 1) both(OPEN, CLOSED);
  both(OPEN, OPEN); both(OPEN, OPEN);
  assert.equal(pieceAt("e5"), "bP");
  assert.equal(G.state.turn, "w");
});

test("ikki kishi: belgilar bir xil bo'lsa yoki belgi bo'lmasa — kadrdagi joyga qaraladi", () => {
  clock.now += 5000;
  G.setMode(2);
  frame([{ lm: hand(0.2, 0.5, OPEN), label: R }, { lm: hand(0.8, 0.5, OPEN), label: R }]);
  assert.ok(G.trackers.w.landmarks[4].x < 0.5);
  assert.ok(G.trackers.b.landmarks[4].x > 0.5);
  clock.now += 1000;
  frame([{ lm: hand(0.8, 0.5, OPEN), label: undefined }]);
  assert.equal(G.trackers.b.lastSeenTs, clock.now);
  assert.notEqual(G.trackers.w.lastSeenTs, clock.now);
});

test("rejimni almashtirish holatni tozalaydi", () => {
  G.setMode(2);
  G.setMode(1);
  assert.equal(G.state.mode, 1);
  assert.equal(G.state.tracking, G.trackers.solo);
  assert.ok(!G.state.drag.active);
});

// ---------- Bosh sahifa: kamera yoqilgandan keyingi mashq ----------
test("mashq: qo'l topiladi -> chimchiladi -> qo'yib yuboriladi -> o'yin ochiladi, figura ushlanmaydi", () => {
  clock.now += 5000;
  G.setMode(1);
  G.resetGame();
  G.state.cameraOn = true;
  G.startWarmup();
  assert.equal(G.state.phase, "warmup");
  const tick = (gap, dt = 33) => {
    clock.now += dt;
    G.onHandResults({ multiHandLandmarks: [hand(0.5, 0.5, gap)], multiHandedness: [{ label: "Left" }] });
    G.animationLoop(clock.now);
  };
  tick(OPEN);
  assert.equal(G.state.warmup.step, 1);
  tick(CLOSED);
  assert.equal(G.state.warmup.step, 2);
  tick(OPEN);
  tick(OPEN);
  assert.equal(G.state.warmup.step, 3);
  assert.equal(G.state.phase, "warmup", "darhol emas, biroz kutib o'tadi");
  tick(OPEN, 800);
  assert.equal(G.state.phase, "game");
  assert.ok(!G.state.drag.active);
  G.state.cameraOn = false;
});

// ---------- Sozlamalar: raqib, rang, daraja ----------
test("sozlamalar: kompyuter + qora -> taxta aylanadi; O'zim -> qaytadi", () => {
  G.state.phase = "start";
  G.setMode(1);
  G.setColorChoice("b");
  G.setOpponent("computer");
  assert.equal(G.state.opponent, "computer");
  assert.equal(G.state.humanColor, "b");
  assert.equal(G.state.orientation, "b");
  G.setOpponent("self");
  assert.equal(G.state.orientation, "w");
  G.setColorChoice("w");
});

test("sozlamalar: tasodifiy rang va daraja chegaralari", () => {
  G.state.phase = "start";
  const realRandom = Math.random;
  Math.random = () => 0.7;
  G.setColorChoice("random");
  G.setOpponent("computer");
  assert.equal(G.state.humanColor, "b");
  Math.random = realRandom;
  G.setLevel(9);
  assert.equal(G.state.level, 5);
  G.setLevel(0);
  assert.equal(G.state.level, 1);
  G.setLevel(2);
  G.setColorChoice("w");
  G.setOpponent("self");
});

test("yuqori panel: 1 kishi / Kompyuter / 2 kishi", () => {
  G.state.phase = "start";
  G.setPlay("computer");
  assert.equal(G.state.mode, 1);
  assert.equal(G.state.opponent, "computer");
  G.setPlay("two");
  assert.equal(G.state.mode, 2);
  assert.equal(G.state.orientation, "w");
  G.setPlay("self");
  assert.equal(G.state.mode, 1);
  assert.equal(G.state.opponent, "self");
});

// ---------- Kompyuterga qarshi ----------
function fakeComputer(replies) {
  return {
    calls: [],
    cancelled: 0,
    warmups: 0,
    warmup() { this.warmups += 1; return Promise.resolve(); },
    requestMove(moves, level) {
      this.calls.push({ moves: moves.slice(), level });
      const r = replies.shift();
      return r instanceof Error ? Promise.reject(r) : Promise.resolve(r === undefined ? null : r);
    },
    cancel() { this.cancelled += 1; }
  };
}
const flush = () => new Promise((resolve) => setImmediate(resolve));
function playRobot() {
  for (let i = 0; i < 60; i += 1) {
    clock.now += 33;
    G.updateRobot(clock.now);
  }
}
function startComputerGame(fake, color, level = 3) {
  clock.now += 5000;
  G.setComputerFactory(() => fake);
  G.state.phase = "game";
  G.setMode(1);
  G.setLevel(level);
  G.setColorChoice(color);
  G.setOpponent("computer");
}
function endComputerGame() {
  G.setOpponent("self");
  G.setColorChoice("w");
  G.setLevel(2);
}

test("kompyuter: o'yinchi yurgach so'rov ketadi, qo'l donani olib borib qo'yadi", async () => {
  const fake = fakeComputer(["e7e5"]);
  startComputerGame(fake, "w");
  assert.equal(fake.calls.length, 0, "oq o'yinchida kompyuter birinchi yurmaydi");
  soloMove("e2", "e4");
  assert.deepEqual(fake.calls[0], { moves: ["e2e4"], level: 3 });
  await flush();
  assert.ok(G.state.robot, "kompyuter qo'li harakatga keldi");
  assert.equal(G.state.turn, "b", "dona qo'yilmaguncha navbat o'zgarmaydi");
  playRobot();
  assert.equal(pieceAt("e5"), "bP");
  assert.equal(G.state.turn, "w");
  assert.equal(G.state.robot, null);
  assert.deepEqual(G.state.moves, ["e2e4", "e7e5"]);
  endComputerGame();
});

test("kompyuter navbatida o'yinchi uning donasini ushlay olmaydi", async () => {
  const fake = fakeComputer(["e7e5"]);
  startComputerGame(fake, "w");
  soloMove("e2", "e4");
  soloMove("d7", "d5");
  assert.equal(pieceAt("d7"), "bP");
  assert.equal(G.state.moves.length, 1);
  await flush();
  playRobot();
  endComputerGame();
});

test("kompyuter: o'yinchi qora bo'lsa taxta aylanadi va kompyuter birinchi yuradi", async () => {
  const fake = fakeComputer(["e2e4", "g1f3"]);
  startComputerGame(fake, "b", 1);
  assert.equal(G.state.orientation, "b");
  assert.deepEqual(fake.calls[0], { moves: [], level: 1 });
  await flush();
  playRobot();
  assert.equal(pieceAt("e4"), "wP");
  soloMoveAt(centerFlipped, "e7", "e5");
  assert.equal(pieceAt("e5"), "bP");
  assert.deepEqual(fake.calls[1].moves, ["e2e4", "e7e5"]);
  await flush();
  playRobot();
  assert.equal(pieceAt("f3"), "wN");
  endComputerGame();
});

test("kompyuter: yangi o'yin eski javobni tashlaydi", async () => {
  const fake = fakeComputer(["e7e5"]);
  startComputerGame(fake, "w");
  soloMove("e2", "e4");
  G.resetGame();
  await flush();
  assert.equal(G.state.robot, null);
  assert.equal(pieceAt("e2"), "wP");
  assert.ok(fake.cancelled >= 1);
  endComputerGame();
});

test("kompyuter: dvijok yuklanmasa O'zim rejimiga qaytadi va xabar chiqadi", async () => {
  const fake = fakeComputer([new Error("Stockfish yuklanmadi")]);
  startComputerGame(fake, "b");
  await flush();
  assert.equal(G.state.opponent, "self");
  assert.match(G.state.computerError, /yuklab bo‘lmadi/);
  endComputerGame();
});

test("kompyuter: dvijok o'yin tanlanganda oldindan yuklanadi, O'zim rejimida yuklanmaydi", () => {
  const fake = fakeComputer([]);
  clock.now += 5000;
  G.setComputerFactory(() => fake);
  G.state.phase = "start";
  G.setMode(1);
  G.setOpponent("self");
  assert.equal(fake.warmups, 0);
  G.setOpponent("computer");
  assert.ok(fake.warmups >= 1);
  assert.equal(fake.calls.length, 0, "bosh sahifada yurish so'ralmaydi");
  endComputerGame();
});

test("kompyuter: xato xabari rejim almashganda va D-panelda", async () => {
  const fake = fakeComputer([new Error("Stockfish yuklanmadi")]);
  startComputerGame(fake, "b");
  await flush();
  assert.match(G.state.computerError, /yuklab bo‘lmadi/);
  assert.match(G.debugLines().join("\n"), /Dvijok: .*yuklab bo‘lmadi/);
  G.setPlay("two");
  assert.equal(G.state.computerError, "");
  G.setPlay("self");
  endComputerGame();
});

test("kompyuter: noqonuniy javob — bir marta qayta so'raladi, keyin O'zim rejimi va o'yin davom etadi", async () => {
  const fake = fakeComputer(["e2e4", "e2e4"]);
  startComputerGame(fake, "w");
  soloMove("d2", "d4");
  for (let i = 0; i < 4; i += 1) await flush();
  assert.equal(fake.calls.length, 2);
  assert.equal(G.state.robot, null);
  assert.equal(G.state.opponent, "self");
  assert.ok(G.state.computerError);
  assert.equal(pieceAt("e2"), "wP");
  assert.equal(pieceAt("d4"), "wP");
  assert.equal(G.state.turn, "b");
  soloMove("e7", "e5");
  assert.equal(pieceAt("e5"), "bP");
  endComputerGame();
});

test("kompyuter: bo'sh (null) javob ham bir marta qayta so'raladi, keyin O'zim rejimi", async () => {
  const fake = fakeComputer([null, null]);
  startComputerGame(fake, "w");
  soloMove("d2", "d4");
  for (let i = 0; i < 4; i += 1) await flush();
  assert.equal(fake.calls.length, 2);
  assert.equal(G.state.opponent, "self");
  assert.ok(G.state.computerError);
  soloMove("e7", "e5");
  assert.equal(pieceAt("e5"), "bP");
  endComputerGame();
});

test("kompyuter: birinchi javob yaroqsiz, ikkinchisi yaxshi — o'yin davom etadi", async () => {
  const fake = fakeComputer([null, "e7e5"]);
  startComputerGame(fake, "w");
  soloMove("e2", "e4");
  for (let i = 0; i < 4; i += 1) await flush();
  assert.equal(G.state.opponent, "computer");
  playRobot();
  assert.equal(pieceAt("e5"), "bP");
  endComputerGame();
});

test("kompyuter: dvijok xatosi saqlangan sozlamani o'zgartirmaydi", async () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  try {
    const fake = fakeComputer([new Error("yuklanmadi")]);
    startComputerGame(fake, "b");
    await flush();
    assert.equal(G.state.opponent, "self");
    assert.equal(JSON.parse(store.get("cvchess.settings.v1")).opponent, "computer");
  } finally {
    delete globalThis.localStorage;
    endComputerGame();
  }
});

test("yuqori panel: 2 kishidan 1 kishiga o'tganda pozitsiya saqlanadi, bosilgan tugma hech narsa qilmaydi", () => {
  freshSolo();
  G.setPlay("two");
  const e2 = sq("e2");
  G.commitMove(e2, G.getLegalMoves(e2.row, e2.col).find((m) => m.row === sq("e4").row && m.col === sq("e4").col));
  G.setPlay("self");
  assert.deepEqual(G.state.moves, ["e2e4"]);
  G.setPlay("self");
  assert.deepEqual(G.state.moves, ["e2e4"]);
  G.setPlay("computer");
  assert.deepEqual(G.state.moves, []);
  G.setPlay("self");
});

test("kompyuter: piyodani o'zi tanlagan figuraga aylantiradi", async () => {
  const fake = fakeComputer(["a2a1n"]);
  startComputerGame(fake, "w");
  const empty = Array.from({ length: 8 }, () => Array(8).fill(null));
  empty[7][7] = "wK"; empty[0][7] = "bK"; empty[6][0] = "bP";   // h1, h8, a2
  G.state.board = empty;
  G.state.turn = "b";
  G.state.castling = { wK: false, wQ: false, bK: false, bQ: false };
  G.maybeStartComputerTurn();
  await flush();
  playRobot();
  assert.equal(pieceAt("a1"), "bN");
  endComputerGame();
});

test("qo'llanma ochiq bo'lsa chimchish dona ushlamaydi; yopilgach yana ushlaydi", () => {
  freshSolo();
  const [x, y] = soloCam(...center("e2"));
  G.openHelp();
  assert.equal(G.state.helpOpen, true);
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  assert.equal(G.state.drag.active, false);
  hold(x, y, OPEN, 3);
  G.toggleHelp();
  assert.equal(G.state.helpOpen, false);
  soloMove("e2", "e4");
  assert.equal(pieceAt("e4"), "wP");
});
