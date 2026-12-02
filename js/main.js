// Interfeys: sahifa elementlari, o'yin holati, chizish, kamera va hammasini bog'lash.
// Qoidalar — engine.js, qo'l kuzatuvi — tracking.js, figuralar — pieces.js, ovoz — sound.js.

import {
  createInitialBoard,
  createInitialCastling,
  inBounds,
  pieceColor,
  getKingSafeMoves,
  applyMoveOnBoard,
  isPromotionMove,
  getPromotionOptions,
  nextCastlingRights,
  nextEnPassant,
  evaluatePosition
} from "./engine.js";
import {
  PINCH_ON_RATIO,
  PINCH_OFF_RATIO,
  HAND_LOST_MS,
  HAND_LOST_DRAGGING_MS,
  HAND_LINKS,
  clamp,
  createTracker,
  resetTracker,
  assignHandsToPlayers,
  processHand
} from "./tracking.js";
import {
  HAND_STYLES, cameraHandPoints, paintHand,
  pinchPose, poseToBoard, planRobotMove, robotFrame, ROBOT_PHASES
} from "./handShadow.js";
import { moveToUci, uciToMove, clampLevel } from "./ai/uci.js";
import { createComputer } from "./ai/computer.js";
import { setPiece } from "./pieces.js";
import { sfx } from "./sound.js";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
// index.html dagi hands.js skript tegidagi versiya bilan bir xil bo'lishi shart.
const HANDS_VERSION = "0.4.1675469240";
// Figura qo'yilayotganda kursor qonuniy katak markaziga shu masofadan (katak ulushida) yaqin bo'lsa,
// figura o'sha katakka "magnit" bilan tushadi — katak chegarasida qo'yib yuborilganda adashmaslik uchun.
const SNAP_RADIUS_CELLS = 0.68;

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const videoOverlay = document.getElementById("videoOverlay");
const enableCameraBtn = document.getElementById("enableCameraBtn");
const mirrorEl = document.getElementById("mirror");
const mirrorVideo = document.getElementById("mirrorVideo");
const mirrorCanvas = document.getElementById("mirrorCanvas");
const mirrorCtx = mirrorCanvas.getContext("2d");
const mirrorState = document.getElementById("mirrorState");
const stepEls = Array.from(document.querySelectorAll(".step"));
const startError = document.getElementById("startError");

const boardWrap = document.getElementById("boardWrap");
const boardEl = document.getElementById("board");
const dragPieceEl = document.getElementById("dragPiece");
const hoverMarkEl = document.getElementById("hoverMark");
const gameOverBannerEl = document.getElementById("gameOverBanner");
const newGameBtn = document.getElementById("newGameBtn");
const soundBtn = document.getElementById("soundBtn");
const debugBtn = document.getElementById("debugBtn");
const shadowBtn = document.getElementById("shadowBtn");
const debugPanel = document.getElementById("debugPanel");
const shadowCanvas = document.getElementById("shadowCanvas");
const shadowCtx = shadowCanvas.getContext("2d");

const statusLine = document.getElementById("statusLine");
const turnBadge = document.getElementById("turnBadge");
const turnText = document.getElementById("turnText");
const opponentTagEl = document.getElementById("opponentTag");
const debugText = document.getElementById("debugText");

const webcamEl = document.getElementById("webcam");
const handCanvas = document.getElementById("handCanvas");
const handCtx = handCanvas.getContext("2d");

const camPanels = {
  w: document.getElementById("camWhite"),
  b: document.getElementById("camBlack")
};

const squareEls = [];

let hands = null;
let camera = null;
let animationRunning = false;

const trackers = {
  solo: createTracker("solo", null),
  w: createTracker("w", "w"),
  b: createTracker("b", "b")
};
trackers.solo.cursorEl = document.getElementById("cursorSolo");
trackers.w.cursorEl = document.getElementById("cursorW");
trackers.b.cursorEl = document.getElementById("cursorB");

const state = {
  mode: 1,
  // Bir kishilik rejimda raqib: "self" — o'yinchi ikkala tomon uchun, "computer" — Stockfish.
  opponent: "self",
  colorChoice: "w",   // "w" | "b" | "random" — o'yinchi tanlovi
  humanColor: "w",    // shu o'yinda o'yinchining haqiqiy rangi
  level: 2,
  thinking: false,      // Stockfish hozir o'ylayapti
  robot: null,          // kompyuter qo'li animatsiyasi: { plan, startTs, move, piece, phase, frame }
  computerError: "",
  slide: null,
  // "start" — bosh sahifa, "warmup" — kamera yoqilgan, qo'l harakati sinab ko'rilmoqda, "game" — o'yin.
  phase: "start",
  warmup: { step: 0, enterAt: 0 },
  boardVersion: 0,
  // Taxtaning pastida turgan rang: "b" bo'lsa taxta 180° aylantirib ko'rsatiladi.
  orientation: "w",
  showShadow: true,
  // Tezlik o'lchovi: ekran kadrlari va qo'l modeli natijalari soni (sekundiga).
  perf: { frames: 0, results: 0, since: 0, renderFps: 0, modelFps: 0 },
  board: createInitialBoard(),
  turn: "w",
  castling: createInitialCastling(),
  enPassant: null,
  // O'yindagi barcha yurishlar UCI ko'rinishida ("e2e4", "e7e8q"): Stockfish va online sinxronlash uchun.
  moves: [],
  promotion: null,
  cameraOn: false,
  trackingError: "",
  hoveredSquare: null,
  lastHoverKey: null,
  validTargets: [],
  checkSquares: [],
  gameOver: false,
  gameOverText: "",
  drag: {
    active: false,
    from: null,
    piece: null,
    offsetX: 0,
    offsetY: 0
  },
  // Hozir yurish huquqiga ega bo'lgan qo'l (bir kishilik rejimda doim "solo").
  tracking: trackers.solo
};

function trackersInUse() {
  return state.mode === 2 ? [trackers.w, trackers.b] : [trackers.solo];
}

function activeTracker() {
  return state.mode === 2 ? trackers[state.turn] : trackers.solo;
}

function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

const SETTINGS_KEY = "cvchess.settings.v1";

function loadSettings() {
  try {
    const saved = JSON.parse(globalThis.localStorage.getItem(SETTINGS_KEY) || "{}");
    if (saved.opponent === "computer" || saved.opponent === "self") state.opponent = saved.opponent;
    if (["w", "b", "random"].includes(saved.colorChoice)) state.colorChoice = saved.colorChoice;
    if (saved.level != null) state.level = clampLevel(saved.level);
  } catch (_) {
    // localStorage yo'q yoki buzilgan — standart sozlamalar qoladi.
  }
}

function saveSettings() {
  try {
    globalThis.localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      opponent: state.opponent, colorChoice: state.colorChoice, level: state.level
    }));
  } catch (_) {
    // Saqlab bo'lmasa ham o'yin ishlayveradi.
  }
}

function isComputerGame() {
  return state.mode === 1 && state.opponent === "computer";
}

function playKey() {
  if (state.mode === 2) return "two";
  return state.opponent === "computer" ? "computer" : "self";
}

// Hamma tanlov tugmalarining belgilanishi va yuqori paneldagi "Kompyuter · N-daraja" yorlig'i.
function updateSelectionUi() {
  document.body.dataset.opponent = state.opponent;
  const mark = (selector, isOn) => document.querySelectorAll(selector).forEach((btn) => {
    const on = isOn(btn);
    btn.classList.toggle("selected", on);
    if (btn.hasAttribute("aria-checked")) btn.setAttribute("aria-checked", String(on));
  });
  mark("button[data-mode]", (b) => Number(b.dataset.mode) === state.mode);
  mark("button[data-play]", (b) => b.dataset.play === playKey());
  mark("button[data-opponent]", (b) => b.dataset.opponent === state.opponent);
  mark("button.opt[data-color]", (b) => b.dataset.color === state.colorChoice);
  mark("button[data-level]", (b) => Number(b.dataset.level) === state.level);
  const tag = isComputerGame() ? "Kompyuter · " + state.level + "-daraja" : "";
  setText(opponentTagEl, tag);
  opponentTagEl.hidden = !tag;
}

function setOpponent(opponent) {
  state.opponent = opponent === "computer" ? "computer" : "self";
  saveSettings();
  resetGame();
}

function setColorChoice(choice) {
  state.colorChoice = ["w", "b", "random"].includes(choice) ? choice : "w";
  saveSettings();
  if (isComputerGame()) resetGame();
  else updateSelectionUi();
}

// Daraja o'yin davomida ham o'zgarishi mumkin: kompyuterning keyingi yurishiga ta'sir qiladi.
function setLevel(level) {
  state.level = clampLevel(level);
  saveSettings();
  updateSelectionUi();
}

function setPlay(play) {
  if (play === playKey()) return;
  if (play === "two") {
    setMode(2);
  } else if (play === "computer") {
    state.opponent = "computer";
    saveSettings();
    setMode(1);
    resetGame();   // kompyuterga qarshi o'yin har doim noldan boshlanadi
  } else {
    state.opponent = "self";
    saveSettings();
    setMode(1);    // pozitsiya saqlanadi
  }
}

// ---------- Kompyuter (Stockfish) ----------
let createComputerImpl = () => createComputer();
let computer = null;
let computerReq = 0;

function setComputerFactory(factory) {
  createComputerImpl = factory;
  computer = null;
}

function getComputer() {
  if (!computer) computer = createComputerImpl();
  return computer;
}

function isHumanTurn() {
  return !isComputerGame() || state.turn === state.humanColor;
}

function cancelComputer() {
  computerReq += 1;
  state.thinking = false;
  state.robot = null;
  if (computer) computer.cancel();
}

// Dvijok (1.8 MB .wasm) kompyuter rejimi tanlangan zahoti yuklana boshlaydi — birinchi yurishgacha tayyor bo'ladi.
function warmupComputer() {
  const c = getComputer();
  if (c.warmup) c.warmup();
}

function maybeStartComputerTurn() {
  if (isComputerGame()) warmupComputer();
  if (!isComputerGame() || isHumanTurn() || state.gameOver) return;
  if (state.phase !== "game" || state.thinking || state.robot) return;
  requestComputerMove(0);
}

// Dvijok ishlamay qolsa "O'zim" rejimiga o'tamiz (saqlangan sozlama o'zgarmaydi: keyingi safar yana urinib ko'riladi).
function fallBackToSelf(message) {
  state.thinking = false;
  if (computer && computer.dispose) computer.dispose();
  computer = null;
  state.opponent = "self";
  state.computerError = message;
  updateSelectionUi();
}

function requestComputerMove(attempt) {
  computerReq += 1;
  const reqId = computerReq;
  state.thinking = true;
  // Bo'sh yoki noqonuniy javob: bir marta qayta so'raymiz, yana yaroqsiz bo'lsa — "O'zim" rejimi.
  const bad = (what) => {
    console.error("Stockfish yaroqsiz javob qaytardi:", what);
    if (attempt < 1) requestComputerMove(attempt + 1);
    else fallBackToSelf("Kompyuter javob bera olmadi — «O‘zim» rejimiga o‘tildi");
  };
  getComputer().requestMove(state.moves, state.level).then((uci) => {
    if (reqId !== computerReq) return;
    if (!uci) {
      bad(uci);
      return;
    }
    const move = uciToMove(state.board, positionCtx(), uci, state.turn);
    if (!move) {
      bad(uci);
      return;
    }
    state.thinking = false;
    startRobotMove(move);
  }).catch((err) => {
    if (reqId !== computerReq) return;
    console.error("Kompyuter dvijogi xatosi:", err);
    fallBackToSelf("Kompyuter dvijogini yuklab bo‘lmadi — «O‘zim» rejimiga o‘tildi");
  });
}

function startRobotMove(move) {
  const cell = boardSizePx() / 8;
  const plan = planRobotMove(squareCenterPx(move.from.row, move.from.col), squareCenterPx(move.to.row, move.to.col), cell);
  state.robot = {
    plan,
    startTs: null,
    move,
    piece: state.board[move.from.row][move.from.col],
    phase: "enter",
    frame: robotFrame(plan, 0)
  };
}

// Har kadrda: qo'l holatini hisoblaydi; bosqich almashganda ovoz va yurish (kadr o'tkazib yuborilsa ham tartib bilan).
function updateRobot(ts) {
  const r = state.robot;
  if (!r) return;
  if (r.startTs == null) r.startTs = ts;
  const f = robotFrame(r.plan, ts - r.startTs);
  const from = ROBOT_PHASES.indexOf(r.phase);
  const to = ROBOT_PHASES.indexOf(f.phase);
  for (let i = from + 1; i <= to; i += 1) {
    if (ROBOT_PHASES[i] === "grab") sfx.grab();
    if (ROBOT_PHASES[i] === "release") commitMove(r.move.from, r.move.to, r.move.promoType || "Q");
  }
  if (state.robot !== r) return;   // commitMove ichida o'yin qayta boshlangan bo'lishi mumkin
  r.phase = f.phase;
  r.frame = f;
  if (f.phase === "done") state.robot = null;
}

function robotCarrying() {
  return Boolean(state.robot && state.robot.frame && state.robot.frame.carrying);
}

function initBoardDom() {
  const frag = document.createDocumentFragment();
  squareEls.length = 0;
  for (let i = 0; i < 64; i += 1) {
    const square = document.createElement("div");
    // Rang ko'rsatish joyiga bog'liq: aylantirilganda ham (7-r)+(7-c) juftligi o'zgarmaydi.
    square.className = "square " + (((Math.floor(i / 8) + (i % 8)) % 2 === 0) ? "light" : "dark");
    const pieceEl = document.createElement("span");
    pieceEl.className = "piece";
    square.appendChild(pieceEl);
    frag.appendChild(square);
    squareEls.push({ sq: square, pieceSpan: pieceEl, row: 0, col: 0 });
  }
  boardEl.innerHTML = "";
  boardEl.appendChild(frag);
  applyOrientation();
}

// Ko'rsatish katagi <-> ichki katak (o'z-o'ziga teskari).
function orient(square) {
  return state.orientation === "b"
    ? { row: 7 - square.row, col: 7 - square.col }
    : { row: square.row, col: square.col };
}

// Har bir DOM katakka ichki (row, col) beriladi va ramkadagi harf/raqamlar tartibi yangilanadi.
function applyOrientation() {
  squareEls.forEach((s, i) => {
    const inner = orient({ row: Math.floor(i / 8), col: i % 8 });
    s.row = inner.row;
    s.col = inner.col;
    s.sq.dataset.row = String(inner.row);
    s.sq.dataset.col = String(inner.col);
  });
  const flipped = state.orientation === "b";
  const files = flipped ? FILES.slice().reverse() : FILES;
  const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
  document.querySelectorAll(".frame-labels").forEach((box) => {
    const labels = box.classList.contains("files") ? files : (flipped ? ranks.slice().reverse() : ranks);
    box.innerHTML = labels.map((l) => "<span>" + l + "</span>").join("");
  });
}

function setOrientation(color) {
  const next = color === "b" ? "b" : "w";
  if (state.orientation === next) return;
  state.orientation = next;
  applyOrientation();
  state.lastHoverKey = undefined;
  state.boardVersion += 1;
  renderBoard();
}

// Joriy pozitsiyaning taxtadan tashqari qismi: rokirovka huquqlari va en passant katagi.
function positionCtx() {
  return { castling: state.castling, enPassant: state.enPassant };
}

function updateGameStateFlags() {
  const result = evaluatePosition(state.board, state.turn, positionCtx());
  state.checkSquares = result.checks.map((p) => moveKey(p.row, p.col));

  if (result.status === "checkmate") {
    state.gameOver = true;
    state.gameOverText = "Shox-mat! O‘yin tugadi.\n" + (result.winner === "w" ? "Oq g‘alaba qozondi." : "Qora g‘alaba qozondi.");
  } else if (result.status === "stalemate") {
    state.gameOver = true;
    state.gameOverText = "Pat! O‘yin durang bilan tugadi.\n" + (state.turn === "w" ? "Oqda" : "Qorada") + " qonuniy yurish qolmadi.";
  } else if (result.status === "insufficient") {
    state.gameOver = true;
    state.gameOverText = "Durang!\nMat qo‘yish uchun yetarli figura qolmadi.";
  } else {
    state.gameOver = false;
    state.gameOverText = "";
  }

  updateGameOverUi();
}

function updateGameOverUi() {
  boardWrap.classList.toggle("game-over", state.gameOver);

  if (!gameOverBannerEl) return;
  if (state.gameOver) {
    gameOverBannerEl.textContent = state.gameOverText;
    gameOverBannerEl.classList.remove("hidden");
  } else {
    gameOverBannerEl.textContent = "";
    gameOverBannerEl.classList.add("hidden");
  }
}

function getLegalMoves(fromRow, fromCol) {
  if (!inBounds(fromRow, fromCol)) return [];
  const piece = state.board[fromRow][fromCol];
  if (!piece) return [];
  if (state.gameOver) return [];

  const color = pieceColor(piece);
  if (color !== state.turn) return [];
  return getKingSafeMoves(state.board, fromRow, fromCol, positionCtx());
}

function moveKey(row, col) {
  return row + "," + col;
}

function findTarget(row, col, targets) {
  return targets.find((m) => m.row === row && m.col === col) || null;
}

function boardSizePx() {
  return boardEl.getBoundingClientRect().width;
}

function cursorToSquare(x, y) {
  const size = boardSizePx();
  const cell = size / 8;
  const col = clamp(Math.floor(x / cell), 0, 7);
  const row = clamp(Math.floor(y / cell), 0, 7);
  return orient({ row, col });
}

// Ichki katakning taxtadagi markazi (piksel, ko'rsatish koordinatasida).
function squareCenterPx(row, col) {
  const cell = boardSizePx() / 8;
  const d = orient({ row, col });
  return { x: (d.col + 0.5) * cell, y: (d.row + 0.5) * cell };
}

function choosePromotionAtCursor() {
  const promo = state.promotion;
  if (!promo) return;
  if (state.tracking.smoothX == null || state.tracking.smoothY == null) return;
  const { row, col } = cursorToSquare(state.tracking.smoothX, state.tracking.smoothY);
  const option = getPromotionOptions(promo).find((o) => o.row === row && o.col === col);
  state.promotion = null;
  if (option) {
    commitMove(promo.from, promo.to, option.type);
  } else {
    sfx.cancel();
  }
}

function startGrab() {
  if (state.gameOver || state.promotion || !state.tracking.handDetected || state.drag.active) return;
  if (state.tracking.smoothX == null || state.tracking.smoothY == null) return;

  const { row, col } = cursorToSquare(state.tracking.smoothX, state.tracking.smoothY);
  const piece = state.board[row][col];
  if (!piece || pieceColor(piece) !== state.turn) return;

  const legal = getLegalMoves(row, col);
  if (legal.length === 0) return;
  state.validTargets = legal;
  state.drag.active = true;
  state.drag.from = { row, col };
  state.drag.piece = piece;

  const center = squareCenterPx(row, col);
  state.drag.offsetX = center.x - state.tracking.smoothX;
  state.drag.offsetY = center.y - state.tracking.smoothY;
  sfx.grab();
}

function cancelGrab() {
  state.drag.active = false;
  state.drag.from = null;
  state.drag.piece = null;
  state.drag.offsetX = 0;
  state.drag.offsetY = 0;
  state.validTargets = [];
}

function switchTurn() {
  state.turn = state.turn === "w" ? "b" : "w";
}

function commitMove(from, to, promoType = "Q") {
  const movingPiece = state.board[from.row][from.col];
  const isCapture = Boolean(state.board[to.row][to.col]) || Boolean(to.enPassant);
  const isPromotion = isPromotionMove(movingPiece, to);
  state.moves.push(moveToUci(from, to, isPromotion ? promoType : null));
  state.board = applyMoveOnBoard(state.board, from, to, promoType);
  if (to.castle) {
    // Rux shohdan keyin o'zi sirpanib boradi (renderBoard'da Web Animations bilan).
    state.slide = to.castle === "K"
      ? { from: { row: from.row, col: 7 }, to: { row: from.row, col: 5 } }
      : { from: { row: from.row, col: 0 }, to: { row: from.row, col: 3 } };
  }
  state.boardVersion += 1;
  state.castling = nextCastlingRights(state.castling, from, to, movingPiece);
  state.enPassant = nextEnPassant(movingPiece, from, to);
  switchTurn();
  updateGameStateFlags();
  playMoveSound({ isCapture, isPromotion, isCastle: Boolean(to.castle) });
  maybeStartComputerTurn();
}

// Har xil holat uchun har xil ovoz: o'yin tugashi > shoh > olish/rokirovka/oddiy yurish.
function playMoveSound({ isCapture, isPromotion, isCastle }) {
  if (isCapture) sfx.capture();
  else if (isCastle) sfx.castle();
  else sfx.move();
  if (isPromotion) sfx.promote();
  if (state.gameOver) {
    sfx.gameOver(/Shox-mat/.test(state.gameOverText));
  } else if (state.checkSquares.length > 0) {
    sfx.check();
  }
}

function resetGame() {
  cancelComputer();
  state.computerError = "";
  cancelGrab();
  state.board = createInitialBoard();
  state.boardVersion += 1;
  state.turn = "w";
  state.castling = createInitialCastling();
  state.enPassant = null;
  state.promotion = null;
  state.moves = [];
  state.humanColor = state.colorChoice === "random"
    ? (Math.random() < 0.5 ? "w" : "b")
    : state.colorChoice;
  setOrientation(isComputerGame() ? state.humanColor : "w");
  updateGameStateFlags();
  renderBoard();
  updateSelectionUi();
  updateStatusLine();
  maybeStartComputerTurn();
}

// Figura ushlanganda: kursor qonuniy katak markaziga yetarlicha yaqin bo'lsa — o'sha katak,
// aks holda kursor ostidagi katak.
function snapToTarget(x, y) {
  const plain = cursorToSquare(x, y);
  if (!state.drag.active || state.validTargets.length === 0) return plain;
  if (findTarget(plain.row, plain.col, state.validTargets)) return plain;
  const cell = boardSizePx() / 8;
  let best = null;
  let bestDist = Infinity;
  state.validTargets.forEach((m) => {
    const c = squareCenterPx(m.row, m.col);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  });
  return (best && bestDist <= SNAP_RADIUS_CELLS * cell) ? { row: best.row, col: best.col } : plain;
}

function dropGrab() {
  if (!state.drag.active || !state.drag.from) return;
  if (state.gameOver) {
    cancelGrab();
    return;
  }
  if (state.tracking.smoothX == null || state.tracking.smoothY == null) {
    cancelGrab();
    return;
  }

  const from = state.drag.from;
  const piece = state.drag.piece;
  // Barmoqlar ochila boshlagan joy (bo'lsa), aks holda hozirgi kursor joyi.
  const size = boardSizePx();
  const anchor = state.tracking.releaseNorm;
  const dropX = anchor ? clamp(anchor.x * size, 0, size - 1) : state.tracking.smoothX;
  const dropY = anchor ? clamp(anchor.y * size, 0, size - 1) : state.tracking.smoothY;
  state.tracking.releaseNorm = null;
  const cursorSq = snapToTarget(dropX, dropY);
  const move = findTarget(cursorSq.row, cursorSq.col, state.validTargets);

  cancelGrab();

  if (!move) {
    // Noto'g'ri katakka qo'yildi — figura joyiga qaytadi.
    sfx.cancel();
    return;
  }
  if (isPromotionMove(piece, move)) {
    // Figura tanlanmaguncha yurish bajarilmaydi.
    state.promotion = { from, to: move, color: pieceColor(piece) };
    sfx.promoteAsk();
    return;
  }
  commitMove(from, move);
}

function colorName(color) {
  return color === "w" ? "Oq" : "Qora";
}

function updateStatusLine() {
  const cameraText = state.cameraOn ? "YOQILDI" : "O‘CHIQ";
  let text;
  if (state.mode === 2) {
    const part = (t) => colorName(t.color) + ": " + (t.handDetected ? (t.pinch ? "ushlab turibdi" : "qo‘l bor") : "qo‘l yo‘q");
    text = "Kamera: " + cameraText + " | " + part(trackers.w) + " | " + part(trackers.b);
  } else {
    const t = trackers.solo;
    text = "Kamera: " + cameraText + " | Qo‘l: " + (t.handDetected ? "aniqlandi" : "aniqlanmadi") + " | Chimchish: " + (t.pinch ? "BOR" : "YO‘Q");
  }
  if (isComputerGame() && !state.gameOver && !isHumanTurn()) {
    text = (state.thinking ? "Kompyuter o‘ylayapti…" : "Kompyuter yurmoqda…") + " | " + text;
  }
  if (state.computerError) text += " | " + state.computerError;
  if (state.promotion) {
    text = "Piyoda qaysi figuraga aylansin? Kerakli figurani chimchib tanlang (boshqa joy — bekor qilish).";
  } else if (state.trackingError) {
    text += " | Xato: " + state.trackingError;
  }
  setText(statusLine, text);
  setText(turnText, "Navbat: " + colorName(state.turn));
  turnBadge.dataset.turn = state.turn;

  if (state.mode === 2) {
    ["w", "b"].forEach((color) => {
      const t = trackers[color];
      const panel = camPanels[color];
      panel.classList.toggle("active", state.turn === color && !state.gameOver);
      const statusEl = panel.querySelector(".cam-status");
      const want = color === "w" ? "O‘ng qo‘lingizni ko‘rsating" : "Chap qo‘lingizni ko‘rsating";
      setText(statusEl, t.handDetected ? (t.pinch ? "Ushlab turibdi" : "Qo‘l aniqlandi") : want);
    });
  }
}

function updateDebugPanel() {
  if (debugPanel.classList.contains("hidden")) return;
  setText(debugText, debugLines().join("\n"));
}

function debugLines() {
  const fmt = (v, d = 2) => (typeof v === "number" && Number.isFinite(v)) ? v.toFixed(d) : "-";
  const lines = [
    "Rejim: " + state.mode + " kishi",
    "Raqib: " + (isComputerGame() ? "kompyuter, " + state.level + "-daraja, siz — " + colorName(state.humanColor) : "o‘zim"),
    "Ekran: " + fmt(state.perf.renderFps, 0) + " fps | Qo‘l modeli: " + fmt(state.perf.modelFps, 0) + " fps",
    "(qo‘l modeli 20 fps dan past bo‘lsa — kuzatuv sekinlashadi)"
  ];
  if (state.computerError) lines.splice(2, 0, "Dvijok: " + state.computerError);
  trackersInUse().forEach((t) => {
    lines.push(
      "",
      "[" + (t.color ? colorName(t.color) : "Qo‘l") + "]",
      "aniqlandi: " + String(t.handDetected),
      "xomX/xomY: " + fmt(t.rawX, 1) + " / " + fmt(t.rawY, 1),
      "silliqX/silliqY: " + fmt(t.smoothX, 1) + " / " + fmt(t.smoothY, 1),
      "chimchish nisbati: " + fmt(t.pinchDistance, 3) + " (yoqish < " + PINCH_ON_RATIO + ", o‘chirish > " + PINCH_OFF_RATIO + ")",
      "chimchish: " + String(t.pinch),
      "katak: " + (t.hovered ? FILES[t.hovered.col] + (8 - t.hovered.row) : "-")
    );
  });
  if (state.mode === 2) lines.push("", "Oxirgi qo‘l belgilari: " + (state.lastHandLabels || "-"));
  return lines;
}

function updateCursorAndHover(nowTs) {
  const size = boardSizePx();
  const active = state.tracking;

  trackersInUse().forEach((t) => {
    // Figura ushlanganda qo'l bir lahza yo'qolsa ham figura tushib ketmasin.
    const lostAfter = (t === active && state.drag.active) ? HAND_LOST_DRAGGING_MS : HAND_LOST_MS;
    t.handDetected = (nowTs - t.lastSeenTs) < lostAfter;
    if (!t.handDetected) {
      t.pinch = false;
      t.releaseFrames = 0;
    }

    if (size > 0 && t.normX != null && t.normY != null) {
      // Filtrlangan qiymat [0..1] da saqlanadi, shuning uchun oyna o'lchami o'zgarsa ham to'g'ri ishlaydi.
      t.smoothX = clamp(t.normX * size, 0, size - 1);
      t.smoothY = clamp(t.normY * size, 0, size - 1);
      t.hovered = cursorToSquare(t.smoothX, t.smoothY);
      t.cursorEl.style.transform = "translate(" + t.smoothX + "px, " + t.smoothY + "px)" + (t.pinch ? " scale(0.85)" : "");
    }

    t.cursorEl.classList.toggle("pinch", t.pinch);
    t.cursorEl.classList.toggle("faded", !t.handDetected);
    t.cursorEl.classList.toggle("inactive", (state.mode === 2 && t !== active) || !isHumanTurn());
  });

  // Ushlanganda "magnit": yoritilgan katak figura aslida tushadigan katak bilan bir xil bo'ladi.
  state.hoveredSquare = (active.smoothX != null && active.handDetected && isHumanTurn())
    ? snapToTarget(active.smoothX, active.smoothY)
    : null;

  // Yoritish alohida qatlam bo'lib, transform bilan siljiydi: kataklar va figuralar qayta chizilmaydi.
  const hoverKey = state.hoveredSquare ? moveKey(state.hoveredSquare.row, state.hoveredSquare.col) : null;
  if (hoverKey !== state.lastHoverKey) {
    state.lastHoverKey = hoverKey;
    if (state.hoveredSquare) {
      const d = orient(state.hoveredSquare);
      hoverMarkEl.style.transform = "translate(" + (d.col * 100) + "%, " + (d.row * 100) + "%)";
      hoverMarkEl.style.display = "block";
    } else {
      hoverMarkEl.style.display = "none";
    }
    // Ushlangan figura yangi qonuniy katak ustiga kelganda yengil "tik" ovozi.
    if (state.drag.active && state.hoveredSquare && findTarget(state.hoveredSquare.row, state.hoveredSquare.col, state.validTargets)) {
      sfx.tick();
    }
  }

  const carry = robotCarrying() ? state.robot : null;
  let dragX = null;
  let dragY = null;
  let dragPiece = null;
  if (state.drag.active && state.drag.piece && active.smoothX != null && active.smoothY != null) {
    dragX = active.smoothX + state.drag.offsetX;
    dragY = active.smoothY + state.drag.offsetY;
    dragPiece = state.drag.piece;
  } else if (carry) {
    dragX = carry.frame.x;
    dragY = carry.frame.y;
    dragPiece = carry.piece;
  }
  if (dragPiece) {
    const pieceSize = Math.round((size / 8) * 0.95) + "px";
    dragPieceEl.style.display = "block";
    if (dragPieceEl.style.width !== pieceSize) {
      dragPieceEl.style.width = pieceSize;
      dragPieceEl.style.height = pieceSize;
    }
    dragPieceEl.style.transform = "translate(" + dragX + "px, " + dragY + "px) translate(-50%, -50%)";
    setPiece(dragPieceEl, dragPiece);
  } else {
    dragPieceEl.style.display = "none";
    setPiece(dragPieceEl, null);
  }
}

// Taxta ustida kursor atrofida qo'l skeletining yarim shaffof "soyasi".
// Unumdorlik uchun: canvas 1x o'lchamda (Retina'da ham), va faqat qo'l holati o'zgarganda qayta chiziladi.
// Ekran sekundiga 60–120 marta yangilanadi, qo'l natijasi esa ~30 marta keladi.
let shadowSignature = "";

function drawHandShadows() {
  const size = boardSizePx();
  if (size <= 0) return;

  const visible = state.showShadow
    ? trackersInUse().filter((t) => t.handDetected && t.landmarks && t.smoothX != null)
    : [];
  // Kompyuter qo'li soya o'chirilgan bo'lsa ham chiziladi — u kompyuter yurishining yagona ko'rsatkichi.
  const robot = state.robot && state.robot.frame;
  const parts = visible.map((t) => t.id + ":" + t.resultSeq + ":" + Math.round(t.smoothX) + "," + Math.round(t.smoothY));
  if (robot) parts.push("r:" + Math.round(robot.x) + "," + Math.round(robot.y) + "," + robot.pinch.toFixed(2));
  const signature = parts.length === 0 ? "" : Math.round(size) + "|" + state.tracking.id + "|" + parts.join("|");
  if (signature === shadowSignature) return;
  shadowSignature = signature;

  // Soya yumshoq bo'lgani uchun canvas yarim o'lchamda chiziladi (4 baravar kam piksel).
  const px = Math.round(size / 2);
  if (shadowCanvas.width !== px || shadowCanvas.height !== px) {
    shadowCanvas.width = px;
    shadowCanvas.height = px;
  }
  shadowCtx.setTransform(0.5, 0, 0, 0.5, 0, 0);
  shadowCtx.clearRect(0, 0, size, size);

  const cell = size / 8;
  const active = state.tracking;

  visible.forEach((t) => {
    const pts = cameraHandPoints(t.landmarks, t.smoothX, t.smoothY, cell);
    if (!pts) return;
    shadowCtx.globalAlpha = (state.mode === 2 && t !== active) ? 0.3 : 0.75;
    paintHand(shadowCtx, pts, cell, t.color === "b" ? HAND_STYLES.b : HAND_STYLES.w);
  });
  if (robot) {
    shadowCtx.globalAlpha = 0.85;
    paintHand(shadowCtx, poseToBoard(pinchPose(robot.pinch), robot.x, robot.y, cell, true), cell, HAND_STYLES.robot);
  }
  shadowCtx.globalAlpha = 1;
}

function renderBoard() {
  const validSet = new Set(state.validTargets.map((m) => moveKey(m.row, m.col)));
  const checkSet = new Set(state.checkSquares);
  const promoMap = new Map();
  if (state.promotion) {
    getPromotionOptions(state.promotion).forEach((o) => promoMap.set(moveKey(o.row, o.col), o));
  }
  const originSq = state.drag.active ? state.drag.from : (state.promotion ? state.promotion.from : null);

  squareEls.forEach(({ sq, pieceSpan, row, col }) => {
    const key = moveKey(row, col);
    const piece = state.board[row][col];
    const promoOption = promoMap.get(key);

    const isOrigin = Boolean(originSq && originSq.row === row && originSq.col === col);
    const robotLifted = robotCarrying() && state.robot.move.from.row === row && state.robot.move.from.col === col;
    const hiddenByDrag = (state.drag.active && isOrigin) || robotLifted;
    if (promoOption) {
      setPiece(pieceSpan, promoOption.piece);
    } else {
      setPiece(pieceSpan, (piece && !hiddenByDrag) ? piece : null);
    }

    sq.classList.toggle("promo-option", Boolean(promoOption));
    sq.classList.toggle("grabbed-origin", isOrigin);
    sq.classList.toggle("valid-target", validSet.has(key));
    sq.classList.toggle("in-check", checkSet.has(key));
  });
  if (state.slide) {
    animateSlide(state.slide);
    state.slide = null;
  }
}

// Dona eski katakdan yangisiga sirpanadi: faqat transform, 260 ms.
function animateSlide(slide) {
  const el = squareEls.find((s) => s.row === slide.to.row && s.col === slide.to.col);
  if (!el || typeof el.pieceSpan.animate !== "function") return;
  const a = orient(slide.from);
  const b = orient(slide.to);
  const cell = boardSizePx() / 8;
  const dx = (a.col - b.col) * cell;
  const dy = (a.row - b.row) * cell;
  el.pieceSpan.animate(
    [{ transform: "translate(" + dx + "px, " + dy + "px)" }, { transform: "translate(0, 0)" }],
    { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
  );
}

function drawSkeleton(ctx, pts, lineColor, dotColor, width = 2) {
  ctx.lineWidth = width;
  ctx.strokeStyle = lineColor;
  ctx.beginPath();
  HAND_LINKS.forEach(([a, b]) => {
    ctx.moveTo(pts[a].x, pts[a].y);
    ctx.lineTo(pts[b].x, pts[b].y);
  });
  ctx.stroke();
  ctx.fillStyle = dotColor;
  pts.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, width * 1.1, 0, Math.PI * 2);
    ctx.fill();
  });
}

function onHandResults(results) {
  const now = performance.now();
  state.perf.results += 1;
  if (state.phase === "warmup") drawMirror(results);

  if (state.mode === 2) {
    const { assigned, labels } = assignHandsToPlayers(results);
    state.lastHandLabels = labels.map((h) => (h.label || "?") + "→" + (h.color ? colorName(h.color) : "?")).join(", ");
    ["w", "b"].forEach((color) => {
      const canvas = camPanels[color].querySelector(".cam-canvas");
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const lm = assigned[color];
      if (!lm) return;
      processHand(trackers[color], lm, now, boardSizePx());
      // Oynada kadrning ko'zgulangan yarmi ko'rinadi: qora — chap yarmi, oq — o'ng yarmi.
      const pts = lm.map((p) => {
        const mirroredX = 1 - p.x;
        const localX = color === "b" ? mirroredX * 2 : (mirroredX - 0.5) * 2;
        return { x: localX * canvas.width, y: p.y * canvas.height };
      });
      drawSkeleton(ctx, pts, color === "w" ? "#00ff85" : "#ffb000", "#ff2d55");
    });
    return;
  }

  // Bir kishilik rejim: kichik oynaga skelet chiziladi (canvas CSS orqali ko'zgulangan).
  handCtx.clearRect(0, 0, handCanvas.width, handCanvas.height);
  const landmarks = results.multiHandLandmarks && results.multiHandLandmarks[0];
  if (!landmarks) {
    trackers.solo.pinchDistance = Infinity;
    return;
  }
  processHand(trackers.solo, landmarks, now, boardSizePx());
  const pts = landmarks.map((p) => ({ x: p.x * handCanvas.width, y: p.y * handCanvas.height }));
  drawSkeleton(handCtx, pts, "#00ff85", "#ff2d55");
}

// Bosh sahifadagi oynaga qo'l skeleti (canvas CSS orqali ko'zgulangan, xuddi kichik kamera oynasidek).
function drawMirror(results) {
  mirrorCtx.clearRect(0, 0, mirrorCanvas.width, mirrorCanvas.height);
  (results.multiHandLandmarks || []).forEach((lm) => {
    const pts = lm.map((p) => ({ x: p.x * mirrorCanvas.width, y: p.y * mirrorCanvas.height }));
    drawSkeleton(mirrorCtx, pts, "#eed6ae", "#d99a3e", 3);
    const mx = (pts[4].x + pts[8].x) / 2;
    const my = (pts[4].y + pts[8].y) / 2;
    mirrorCtx.beginPath();
    mirrorCtx.arc(mx, my, 14, 0, Math.PI * 2);
    mirrorCtx.strokeStyle = "#d99a3e";
    mirrorCtx.lineWidth = 3;
    mirrorCtx.stroke();
  });
}

const WARMUP_TEXT = [
  "Qo‘lingizni kameraga ko‘rsating",
  "Qo‘l topildi — endi chimching",
  "Ushlab turibsiz — qo‘yib yuboring",
  "Ajoyib! O‘yin boshlanmoqda…"
];

// Kamera yoqilgach: qo'l topildi -> chimchildi -> qo'yib yuborildi. Uchinchi qadamdan keyin o'yin ochiladi.
function updateWarmup(ts) {
  const w = state.warmup;
  const hand = trackersInUse().find((t) => t.handDetected);
  if (w.step === 0 && hand) {
    w.step = 1;
    sfx.tick();
  } else if (w.step === 1 && hand && hand.pinch) {
    w.step = 2;
    sfx.grab();
  } else if (w.step === 2 && hand && !hand.pinch) {
    w.step = 3;
    w.enterAt = ts + 700;
    sfx.move();
  } else if (w.step === 3 && ts >= w.enterAt) {
    enterGame();
    return;
  }
  renderWarmup();
}

function renderWarmup() {
  const step = state.warmup.step;
  mirrorEl.classList.toggle("found", step >= 1);
  stepEls.forEach((el, i) => {
    el.classList.toggle("done", i < step);
    el.classList.toggle("current", i === step);
  });
  setText(mirrorState, state.phase === "warmup" ? WARMUP_TEXT[step] : "Kamera o‘chiq");
}

function startWarmup() {
  state.phase = "warmup";
  state.warmup = { step: 0, enterAt: 0 };
  mirrorVideo.srcObject = webcamEl.srcObject;
  const p = mirrorVideo.play && mirrorVideo.play();
  if (p && p.catch) p.catch(() => {});
  mirrorEl.classList.add("live");
  enableCameraBtn.disabled = false;
  setText(enableCameraBtn, "O‘yinga o‘tish");
  renderWarmup();
}

function enterGame() {
  state.phase = "game";
  if (mirrorVideo.pause) mirrorVideo.pause();
  mirrorVideo.srcObject = null;
  mirrorCtx.clearRect(0, 0, mirrorCanvas.width, mirrorCanvas.height);
  // Bosh sahifadagi chimchish o'yinda figura ushlab olmasin.
  trackersInUse().forEach((t) => {
    t.prevPinch = t.pinch;
    t.releaseNorm = null;
  });
  startScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  videoOverlay.classList.remove("hidden");
  lastUiKey = "";
  maybeStartComputerTurn();
}

function onRailButton() {
  if (state.phase === "warmup") enterGame();
  else enableCamera();
}

function updateInteractionTransitions() {
  const t = state.tracking;
  const pinch = t.pinch;
  const prev = t.prevPinch;

  // O'yin tugagan yoki kompyuter navbati: o'yinchi dona ushlay olmaydi.
  if (state.gameOver || !isHumanTurn()) {
    if (state.drag.active) cancelGrab();
  } else {
    if (pinch && !prev) {
      if (state.promotion) {
        choosePromotionAtCursor();
      } else {
        startGrab();
      }
    }

    if (!pinch && prev && state.drag.active) {
      if (t.handDetected) {
        dropGrab();
      } else {
        cancelGrab();
        sfx.cancel();
      }
    }
  }

  trackersInUse().forEach((tr) => { tr.prevPinch = tr.pinch; });
}

let lastUiKey = "";
let lastDebugTs = 0;

function uiStateKey() {
  const parts = [state.mode, state.turn, state.boardVersion, state.drag.active, state.promotion ? 1 : 0,
    state.gameOver, state.cameraOn, state.trackingError, state.showShadow, state.orientation,
    state.opponent, state.level, state.thinking, state.computerError,
    state.robot ? state.robot.phase : ""];
  trackersInUse().forEach((t) => parts.push(t.resultSeq, t.handDetected, t.pinch));
  return parts.join("|");
}

function animationLoop(ts) {
  if (!state.cameraOn) {
    animationRunning = false;
    return;
  }

  const perf = state.perf;
  perf.frames += 1;
  if (ts - perf.since >= 1000) {
    const secs = (ts - perf.since) / 1000;
    perf.renderFps = perf.frames / secs;
    perf.modelFps = perf.results / secs;
    perf.frames = 0;
    perf.results = 0;
    perf.since = ts;
  }

  state.tracking = activeTracker();
  updateRobot(ts);
  updateCursorAndHover(ts);

  if (state.phase === "warmup") {
    updateWarmup(ts);
    trackersInUse().forEach((tr) => { tr.prevPinch = tr.pinch; });
    requestAnimationFrame(animationLoop);
    return;
  }

  updateInteractionTransitions();

  // Ekran 60–120 Hz da yangilanadi, qo'l natijasi esa ~30 marta keladi. Taxta, soya va matnlar
  // faqat biror narsa o'zgarganda qayta chiziladi — qo'l modeliga ko'proq vaqt qoladi.
  const key = uiStateKey();
  if (key !== lastUiKey) {
    lastUiKey = key;
    drawHandShadows();
    renderBoard();
    updateStatusLine();
  } else if (state.robot) {
    drawHandShadows();
  }
  if (ts - lastDebugTs > 250) {
    lastDebugTs = ts;
    updateDebugPanel();
  }

  requestAnimationFrame(animationLoop);
}

function setMode(mode) {
  state.mode = mode === 2 ? 2 : 1;
  document.body.dataset.mode = String(state.mode);
  cancelComputer();
  state.computerError = "";
  cancelGrab();
  Object.values(trackers).forEach(resetTracker);
  state.tracking = activeTracker();
  state.hoveredSquare = null;
  state.lastHoverKey = undefined;

  trackers.solo.cursorEl.classList.toggle("hidden", state.mode !== 1);
  trackers.w.cursorEl.classList.toggle("hidden", state.mode !== 2);
  trackers.b.cursorEl.classList.toggle("hidden", state.mode !== 2);
  handCtx.clearRect(0, 0, handCanvas.width, handCanvas.height);

  setOrientation(isComputerGame() ? state.humanColor : "w");
  updateSelectionUi();

  if (hands) hands.setOptions({ maxNumHands: state.mode });
  if (state.cameraOn) attachPanelVideos();
  camPanels.w.querySelector(".cam-canvas").getContext("2d").clearRect(0, 0, 320, 480);
  camPanels.b.querySelector(".cam-canvas").getContext("2d").clearRect(0, 0, 320, 480);
  updateStatusLine();
  maybeStartComputerTurn();
}

// Ikki kishilik oynalar asosiy kamera oqimini ko'rsatadi (kamera faqat bir marta ochiladi).
// Bir kishilik rejimda ular uziladi, aks holda yashirin videolar ham orqada ishlab, kompyuterni yuklaydi.
function attachPanelVideos() {
  const stream = state.mode === 2 ? webcamEl.srcObject : null;
  document.querySelectorAll(".cam-video").forEach((video) => {
    if (!stream) {
      if (video.srcObject) {
        video.pause();
        video.srcObject = null;
      }
      return;
    }
    if (video.srcObject !== stream) {
      video.srcObject = stream;
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    }
  });
}

async function enableCamera() {
  startError.textContent = "";
  sfx.unlock();

  if (!window.Hands || !window.Camera) {
    startError.textContent = "MediaPipe yuklanmadi. Iltimos, internet aloqasini tekshirib, sahifani qayta yuklang.";
    return;
  }

  enableCameraBtn.disabled = true;
  setText(enableCameraBtn, "Kamera ochilmoqda…");
  setText(mirrorState, "Brauzer ruxsat so‘ramoqda");

  try {
    hands = new window.Hands({
      locateFile: (file) => "https://cdn.jsdelivr.net/npm/@mediapipe/hands@" + HANDS_VERSION + "/" + file
    });

    hands.setOptions({
      maxNumHands: state.mode,
      // 1 = to'liq model: qo'lni aniqroq topadi va barmoq nuqtalari kamroq titraydi.
      modelComplexity: 1,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.5
    });

    hands.onResults(onHandResults);

    camera = new window.Camera(webcamEl, {
      onFrame: async () => {
        try {
          await hands.send({ image: webcamEl });
          state.trackingError = "";
        } catch (err) {
          if (!state.trackingError) console.error("MediaPipe Hands xatosi:", err);
          state.trackingError = "qo‘l modelini ishga tushirib bo‘lmadi (internetni tekshiring)";
        }
      },
      width: 640,
      height: 480
    });

    await camera.start();

    state.cameraOn = true;
    attachPanelVideos();
    startWarmup();

    if (!animationRunning) {
      animationRunning = true;
      requestAnimationFrame(animationLoop);
    }
  } catch (err) {
    console.error("Kamerani yoqishda xato:", err);
    enableCameraBtn.disabled = false;
    setText(enableCameraBtn, "Qayta urinish");
    setText(mirrorState, "Kamera o‘chiq");
    startError.textContent = cameraErrorMessage(err);
  }
}

function cameraErrorMessage(err) {
  const name = err && err.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
    return "Kameraga ruxsat berilmadi. Brauzer sozlamalarida kameraga ruxsat bering va sahifani https yoki localhost orqali oching.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") {
    return "Kamera topilmadi. Kamera ulanganini tekshiring.";
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return "Kamera band: uni boshqa dastur (Zoom, Teams va h.k.) ishlatayotgan bo‘lishi mumkin. O‘sha dasturni yopib, qayta urinib ko‘ring.";
  }
  if (!window.isSecureContext) {
    return "Kamera faqat https yoki localhost orqali ishlaydi. Sahifani http://localhost:8000 orqali oching.";
  }
  const detail = err && err.message ? " (" + err.message + ")" : "";
  return "Kameraga ulanish amalga oshmadi" + detail + ".";
}

function toggleSound() {
  sfx.setEnabled(!sfx.isEnabled());
  soundBtn.textContent = sfx.isEnabled() ? "🔊" : "🔇";
  soundBtn.classList.toggle("off", !sfx.isEnabled());
  if (sfx.isEnabled()) sfx.grab();
}

function toggleShadow() {
  state.showShadow = !state.showShadow;
  shadowBtn.classList.toggle("off", !state.showShadow);
  drawHandShadows();
}

function toggleDebug() {
  const show = debugPanel.classList.contains("hidden");
  debugPanel.classList.toggle("hidden", !show);
  debugBtn.classList.toggle("off", !show);
  if (show) updateDebugPanel();
}

function boot() {
  initBoardDom();
  // Server haqidagi eslatma faqat kompyuterda ishga tushirilganda kerak; internetdagi sahifada yashiriladi.
  const devNote = document.querySelector(".dev-note");
  const host = typeof location !== "undefined" ? location.hostname : "localhost";
  if (devNote && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(host)) devNote.hidden = true;
  loadSettings();
  setMode(1);
  resetGame();
  enableCameraBtn.addEventListener("click", onRailButton);
  newGameBtn.addEventListener("click", resetGame);
  soundBtn.addEventListener("click", toggleSound);
  debugBtn.addEventListener("click", toggleDebug);
  shadowBtn.addEventListener("click", toggleShadow);
  document.querySelectorAll("button[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(Number(btn.dataset.mode)));
  });
  document.querySelectorAll("button[data-play]").forEach((btn) => {
    btn.addEventListener("click", () => setPlay(btn.dataset.play));
  });
  document.querySelectorAll("button[data-opponent]").forEach((btn) => {
    btn.addEventListener("click", () => setOpponent(btn.dataset.opponent));
  });
  document.querySelectorAll("button.opt[data-color]").forEach((btn) => {
    btn.addEventListener("click", () => setColorChoice(btn.dataset.color));
  });
  document.querySelectorAll("button[data-level]").forEach((btn) => {
    btn.addEventListener("click", () => setLevel(Number(btn.dataset.level)));
  });
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = (e.key || "").toLowerCase();
    if (key === "d") toggleDebug();
    if (key === "m") toggleSound();
    if (key === "s") toggleShadow();
  });
}

boot();

// Faqat testlar uchun (tests/*.test.js): o'yin holatiga tashqaridan qarash va kadrlarni qo'lda yuborish.
export const __test = {
  setOrientation,
  state,
  trackers,
  setMode,
  setOpponent, setColorChoice, setLevel, setPlay,
  setComputerFactory, maybeStartComputerTurn, updateRobot,
  renderBoard,
  debugLines,
  resetGame,
  commitMove,
  getLegalMoves,
  getPromotionOptions,
  onHandResults,
  activeTracker,
  updateCursorAndHover,
  updateInteractionTransitions,
  drawHandShadows,
  startWarmup,
  animationLoop
};
