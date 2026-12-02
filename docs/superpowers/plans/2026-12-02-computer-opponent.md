# Kompyuterga qarshi o'yin (Stockfish) — implementatsiya rejasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Maqsad:** "Bir kishi" rejimida o'yinchi bitta rangni qo'li bilan o'ynaydi, ikkinchisini brauzer ichidagi Stockfish o'ynaydi; kompyuter yurishi taxtada "kompyuter qo'li" animatsiyasi bilan ko'rsatiladi.

**Arxitektura:** Stockfish 19 lite (bir oqimli WASM) `vendor/stockfish/` da lokal turadi va o'z Web Worker'ida ishlaydi. `js/ai/uci.js` — toza funksiyalar (yurish ↔ UCI, darajalar), `js/ai/computer.js` — Worker bilan UCI suhbati, `js/handShadow.js` — qo'l soyasi chizgichi va kompyuter qo'li vaqt jadvali. `main.js` ga faqat ulanish kodi qo'shiladi: yurishlar ro'yxati, taxtani aylantirish, sozlamalar, kompyuter navbati.

**Texnologiyalar:** Sof JavaScript (ES modullar, build yo'q), Web Worker, Stockfish.js 19.0.1 (GPL-3.0), Canvas 2D, Web Animations API, `node:test`.

**Spec:** [docs/superpowers/specs/2026-12-02-computer-opponent-design.md](../specs/2026-12-02-computer-opponent-design.md)

**Umumiy qoidalar:**
- Testlar: `node --test tests/` (loyiha papkasida). Har topshiriq oxirida hamma testlar o'tishi shart.
- Kod izohlari va foydalanuvchiga ko'rinadigan matnlar o'zbekcha, apostrof — `‘` (U+2018), mavjud kod uslubida.
- Commit faqat lokal, `feature/computer-and-online` branchida. **Push qilinmaydi.**
- Har commit oxirida: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

---

## Fayllar xaritasi

| Fayl | Holat | Vazifasi |
|---|---|---|
| `vendor/stockfish/stockfish-19-lite-single.js`, `.wasm`, `Copying.txt`, `README.md` | yangi | Stockfish dvijogi, litsenziya, versiya/manba/sha256 |
| `js/ai/uci.js` | yangi | Darajalar, yurish ↔ UCI, `position`/`bestmove` satrlari |
| `js/ai/computer.js` | yangi | Worker yaratish, UCI qo'l siqishuvi, so'rovlar navbati, bekor qilish, vaqt tugashi va qayta urinish |
| `js/handShadow.js` | yangi | Qo'l soyasi nuqtalari va chizish (o'yinchi + kompyuter), kompyuter qo'li shakli va vaqt jadvali |
| `js/main.js` | o'zgaradi | `state.moves`, taxtani aylantirish, sozlamalar, kompyuter navbati, robot animatsiyasi, rux sirpanishi |
| `index.html` | o'zgaradi | Bir kishi tanlovlari (raqib/rang/daraja), yuqori paneldagi uchinchi tugma, raqib yorlig'i |
| `css/style.css` | o'zgaradi | Yangi tanlov tugmalari va yorliq stillari |
| `tests/uci.test.js`, `tests/computer.test.js`, `tests/handShadow.test.js` | yangi | Yangi modullar testlari |
| `tests/game.test.js` | o'zgaradi | Yurishlar ro'yxati, aylantirish, sozlamalar, kompyuter o'yini oqimi |
| `README.md` | o'zgaradi | Yangi rejim, tuzilish, Stockfish litsenziyasi |
| `docs/superpowers/specs/2026-12-02-computer-opponent-design.md` | o'zgaradi | `otherHand.js` nomi `handShadow.js` ga o'zgaradi (u o'yinchi qo'lini ham chizadi) |

---

### Task 1: Stockfish fayllarini loyihaga joylash

**Files:**
- Create: `vendor/stockfish/stockfish-19-lite-single.js`, `vendor/stockfish/stockfish-19-lite-single.wasm`, `vendor/stockfish/Copying.txt`, `vendor/stockfish/README.md`

- [ ] **Step 1: Fayllarni yuklab olish (unpkg — npm paketining nusxasi)**

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
mkdir -p vendor/stockfish
curl -fsSL -o vendor/stockfish/stockfish-19-lite-single.js   https://unpkg.com/stockfish@19.0.1/bin/stockfish-19-lite-single.js
curl -fsSL -o vendor/stockfish/stockfish-19-lite-single.wasm https://unpkg.com/stockfish@19.0.1/bin/stockfish-19-lite-single.wasm
curl -fsSL -o vendor/stockfish/Copying.txt                   https://unpkg.com/stockfish@19.0.1/Copying.txt
ls -l vendor/stockfish
```

Kutiladi: `.js` ≈ 28 KB, `.wasm` ≈ 1.8 MB (1845971 bayt), `Copying.txt` ≈ 35 KB.

- [ ] **Step 2: Ikkinchi CDN (jsDelivr) bilan sha256 solishtirish**

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
for f in bin/stockfish-19-lite-single.js bin/stockfish-19-lite-single.wasm Copying.txt; do
  a=$(curl -fsSL "https://cdn.jsdelivr.net/npm/stockfish@19.0.1/$f" | shasum -a 256 | cut -d' ' -f1)
  b=$(shasum -a 256 "vendor/stockfish/$(basename $f)" | cut -d' ' -f1)
  echo "$(basename $f) $b $([ "$a" = "$b" ] && echo OK || echo MISMATCH)"
done
```

Kutiladi: uch qator, har birida `OK`. `MISMATCH` bo'lsa — to'xtab, foydalanuvchiga xabar bering.

- [ ] **Step 3: `vendor/stockfish/README.md` yozish** (sha256 qiymatlarini 2-qadam natijasidan qo'ying)

```markdown
# Stockfish 19 (lite, bir oqimli)

CV Chess'dagi "Kompyuter" raqibi shu dvijokda ishlaydi. Fayllar o'zgartirilmagan.

- Manba: https://github.com/nmrugg/stockfish.js (npm: `stockfish@19.0.1`, `bin/` papkasi)
- Stockfish: https://stockfishchess.org — litsenziya GPL-3.0 (`Copying.txt`)
- Ishlash usuli: `js/ai/computer.js` uni alohida Web Worker sifatida yuklaydi va UCI matn protokoli orqali gaplashadi.

| Fayl | sha256 |
|---|---|
| stockfish-19-lite-single.js | <2-qadamdagi qiymat> |
| stockfish-19-lite-single.wasm | <2-qadamdagi qiymat> |
| Copying.txt | <2-qadamdagi qiymat> |

Yangilash: shu uch faylni npm paketining yangi versiyasidan oling, ikki CDN bilan sha256 ni solishtiring,
`js/ai/computer.js` dagi `ENGINE_URL` ni yangilang.
```

- [ ] **Step 4: Commit**

```bash
git add vendor/stockfish
git commit -m "Vendor Stockfish 19 lite single-threaded engine (GPL-3.0)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: `js/ai/uci.js` — darajalar va yurish ↔ UCI

**Files:**
- Create: `js/ai/uci.js`
- Test: `tests/uci.test.js`

- [ ] **Step 1: Failing testlarni yozish** — `tests/uci.test.js`

```js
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
```

- [ ] **Step 2: Test yiqilishini ko'rish**

Run: `node --test tests/uci.test.js`
Expected: FAIL — `Cannot find module .../js/ai/uci.js`

- [ ] **Step 3: `js/ai/uci.js` ni yozish**

```js
// Stockfish bilan gaplashish uchun toza funksiyalar: darajalar, yurish <-> UCI satri ("e2e4", "e7e8q"),
// "position" buyrug'i va "bestmove" javobini o'qish. Brauzerga bog'liq emas — tests/uci.test.js.
import { getKingSafeMoves, isPromotionMove, pieceColor } from "../engine.js";

const FILES = "abcdefgh";
const UCI_RE = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/;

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
```

- [ ] **Step 4: Testlar o'tishini ko'rish**

Run: `node --test tests/`
Expected: hamma testlar PASS (eski 34 + yangi 8).

- [ ] **Step 5: Commit**

```bash
git add js/ai/uci.js tests/uci.test.js
git commit -m "Add UCI helpers: levels, move <-> UCI conversion, bestmove parsing

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: `js/ai/computer.js` — Stockfish bilan suhbat

**Files:**
- Create: `js/ai/computer.js`
- Test: `tests/computer.test.js`

Interfeys: `createComputer({ createWorker?, timeoutMs? }) → { requestMove(moves, level) → Promise<string|null>, cancel() }`.
- `requestMove` — UCI yurish (`"e7e5"`) yoki `null` (eskirgan so'rov yoki `bestmove (none)`).
- Yangi `requestMove` yoki `cancel()` oldingi so'rovni eskirgan qiladi; eskirgan so'rov `null` qaytaradi.
- Vaqt tugasa (`timeoutMs`): Worker o'chiriladi, yangisi bilan bir marta qayta urinadi; yana bo'lmasa — `Error("Stockfish javob bermadi")`.
- Worker `onerror` → `Error("Stockfish yuklanmadi…")`.

- [ ] **Step 1: Failing testlarni yozish** — `tests/computer.test.js`

```js
// Stockfish suhbati testlari: haqiqiy dvijok o'rniga buyruqlarni yozib boradigan soxta Worker.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createComputer } from "../js/ai/computer.js";

// silentWorkers — dastlabki shuncha Worker hech narsa javob bermaydi (osilib qolgan dvijok).
function fakeEngine({ best = "e7e5", silentWorkers = 0, failOnCreate = false } = {}) {
  const engine = { workers: [], sent: [] };
  engine.create = () => {
    const w = {
      terminated: false,
      postMessage(cmd) {
        engine.sent.push(cmd);
        if (engine.workers.indexOf(w) < silentWorkers) return;
        const reply = (text) => setTimeout(() => w.onmessage && w.onmessage({ data: text }), 1);
        if (cmd === "uci") reply("id name Stockfish 19\nuciok");
        if (cmd === "isready") reply("readyok");
        if (cmd.startsWith("go ")) reply("info depth 5 score cp 20\nbestmove " + best + " ponder g1f3");
      },
      terminate() { w.terminated = true; }
    };
    engine.workers.push(w);
    if (failOnCreate) setTimeout(() => w.onerror && w.onerror({ message: "404" }), 1);
    return w;
  };
  return engine;
}

test("qo'l siqishuv va buyruqlar tartibi", async () => {
  const e = fakeEngine();
  const c = createComputer({ createWorker: e.create });
  assert.equal(await c.requestMove(["e2e4"], 3), "e7e5");
  assert.deepEqual(e.sent, [
    "uci",
    "setoption name Hash value 16",
    "isready",
    "setoption name Skill Level value 10",
    "position startpos moves e2e4",
    "go movetime 400"
  ]);
});

test("Worker bir marta yaratiladi, keyingi so'rovda qo'l siqishuv takrorlanmaydi", async () => {
  const e = fakeEngine();
  const c = createComputer({ createWorker: e.create });
  await c.requestMove([], 1);
  await c.requestMove(["e2e4", "e7e5"], 5);
  assert.equal(e.workers.length, 1);
  assert.equal(e.sent.filter((s) => s === "uci").length, 1);
  assert.equal(e.sent.at(-1), "go movetime 1000");
});

test("yangi so'rov eskisini bekor qiladi: eskisi null, faqat bitta qidiruv", async () => {
  const e = fakeEngine();
  const c = createComputer({ createWorker: e.create });
  const a = c.requestMove([], 1);
  const b = c.requestMove(["e2e4"], 1);
  assert.equal(await a, null);
  assert.equal(await b, "e7e5");
  assert.equal(e.sent.filter((s) => s.startsWith("go ")).length, 1);
});

test("cancel(): kutilayotgan so'rov null qaytaradi", async () => {
  const e = fakeEngine();
  const c = createComputer({ createWorker: e.create });
  const a = c.requestMove([], 1);
  c.cancel();
  assert.equal(await a, null);
  assert.equal(e.sent.filter((s) => s.startsWith("go ")).length, 0);
});

test("bestmove (none) -> null", async () => {
  const e = fakeEngine({ best: "(none)" });
  const c = createComputer({ createWorker: e.create });
  assert.equal(await c.requestMove([], 1), null);
});

test("javob kelmasa: Worker almashtirilib bir marta qayta uriniladi", async () => {
  const e = fakeEngine({ silentWorkers: 1 });
  const c = createComputer({ createWorker: e.create, timeoutMs: 30 });
  assert.equal(await c.requestMove([], 2), "e7e5");
  assert.equal(e.workers.length, 2);
  assert.equal(e.workers[0].terminated, true);
});

test("ikkinchi urinishda ham javob bo'lmasa — xato", async () => {
  const e = fakeEngine({ silentWorkers: 2 });
  const c = createComputer({ createWorker: e.create, timeoutMs: 30 });
  await assert.rejects(c.requestMove([], 2), /Stockfish javob bermadi/);
});

test("Worker yuklanmasa — xato", async () => {
  const e = fakeEngine({ failOnCreate: true, silentWorkers: 1 });
  const c = createComputer({ createWorker: e.create });
  await assert.rejects(c.requestMove([], 2), /Stockfish yuklanmadi/);
});
```

- [ ] **Step 2: Test yiqilishini ko'rish**

Run: `node --test tests/computer.test.js`
Expected: FAIL — `Cannot find module .../js/ai/computer.js`

- [ ] **Step 3: `js/ai/computer.js` ni yozish**

```js
// Stockfish (vendor/stockfish) bilan UCI orqali gaplashadi. Dvijok o'z Web Worker'ida ishlaydi,
// shuning uchun o'ylash vaqtida qo'l kuzatuvi sekinlashmaydi. Worker birinchi so'rovda yaratiladi.
import { levelOptions, positionCommand, parseBestMove } from "./uci.js";

export const ENGINE_URL = "vendor/stockfish/stockfish-19-lite-single.js";
export const ENGINE_TIMEOUT_MS = 10000;

class EngineTimeout extends Error {}

export function createComputer({
  createWorker = () => new Worker(ENGINE_URL),
  timeoutMs = ENGINE_TIMEOUT_MS
} = {}) {
  let worker = null;
  let started = null;     // qo'l siqishuv (uci -> uciok -> isready -> readyok) va'dasi
  let waiters = [];       // kutilayotgan javob satrlari
  let seq = 0;            // so'rov raqami: kichigi — eskirgan
  let searching = false;  // "go" yuborildi, "bestmove" hali kelmadi
  let chain = Promise.resolve();

  function send(cmd) {
    if (worker) worker.postMessage(cmd);
  }

  function waitFor(pred) {
    return new Promise((resolve, reject) => {
      const w = { pred, resolve, reject, timer: null };
      w.timer = setTimeout(() => {
        waiters = waiters.filter((x) => x !== w);
        reject(new EngineTimeout("Stockfish javob bermadi"));
      }, timeoutMs);
      waiters.push(w);
    });
  }

  function onLine(line) {
    waiters.slice().forEach((w) => {
      if (!w.pred(line)) return;
      clearTimeout(w.timer);
      waiters = waiters.filter((x) => x !== w);
      w.resolve(line);
    });
  }

  function failAll(err) {
    const list = waiters;
    waiters = [];
    list.forEach((w) => {
      clearTimeout(w.timer);
      w.reject(err);
    });
  }

  function stopWorker() {
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      if (worker.terminate) worker.terminate();
    }
    worker = null;
    started = null;
    searching = false;
  }

  function start() {
    if (started) return started;
    worker = createWorker();
    const mine = worker;
    worker.onmessage = (e) => {
      String(e && e.data != null ? e.data : "").split("\n").forEach((l) => onLine(l.trim()));
    };
    worker.onerror = (e) => {
      const err = new Error("Stockfish yuklanmadi" + (e && e.message ? ": " + e.message : ""));
      stopWorker();
      failAll(err);
    };
    started = (async () => {
      const uciok = waitFor((l) => l === "uciok");
      send("uci");
      await uciok;
      send("setoption name Hash value 16");
      const readyok = waitFor((l) => l === "readyok");
      send("isready");
      await readyok;
    })();
    started.catch(() => {
      if (worker === mine) stopWorker();
    });
    return started;
  }

  async function search(moves, level) {
    await start();
    const { skill, movetime } = levelOptions(level);
    send("setoption name Skill Level value " + skill);
    send(positionCommand(moves));
    const best = waitFor((l) => l.startsWith("bestmove"));
    searching = true;
    send("go movetime " + movetime);
    try {
      return parseBestMove(await best);
    } finally {
      searching = false;
    }
  }

  async function run(id, moves, level) {
    if (id !== seq) return null;
    try {
      return await search(moves, level);
    } catch (err) {
      if (!(err instanceof EngineTimeout)) throw err;
      // Dvijok osilib qoldi: Worker'ni almashtirib, bir marta qayta urinamiz.
      stopWorker();
      if (id !== seq) return null;
      return search(moves, level);
    }
  }

  function requestMove(moves, level) {
    seq += 1;
    const id = seq;
    if (searching) send("stop");
    const result = chain.then(() => run(id, moves.slice(), level));
    chain = result.catch(() => {});
    return result;
  }

  function cancel() {
    seq += 1;
    if (searching) send("stop");
  }

  return { requestMove, cancel };
}
```

- [ ] **Step 4: Testlar o'tishini ko'rish**

Run: `node --test tests/`
Expected: hamma testlar PASS.

- [ ] **Step 5: Commit**

```bash
git add js/ai/computer.js tests/computer.test.js
git commit -m "Add Stockfish worker client: UCI handshake, request queue, cancel, timeout retry

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: `js/handShadow.js` — qo'l soyasi chizgichi va kompyuter qo'li jadvali

**Files:**
- Create: `js/handShadow.js`
- Modify: `js/main.js` (importlar 17–31-qatorlar; `drawHandShadows` 511–576-qatorlar)
- Modify: `docs/superpowers/specs/2026-12-02-computer-opponent-design.md` (`otherHand.js` → `handShadow.js`)
- Test: `tests/handShadow.test.js`

Kompyuter qo'li shakli — bosh sahifadagi ko'rsatma rasmidagi qo'l (`index.html`, `.mirror-guide`, 800×600 kadr pikseli, ko'zgu ko'rinishida). Nuqta tartibi MediaPipe bilan bir xil (0 — bilak, 1–4 bosh barmoq, 5–8 ko'rsatkich, 9–12 o'rta, 13–16 nomsiz, 17–20 jimjiloq).

- [ ] **Step 1: Failing testlarni yozish** — `tests/handShadow.test.js`

```js
// Qo'l soyasi va kompyuter qo'li: nuqtalar geometriyasi va vaqt jadvali.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cameraHandPoints, pinchPose, poseToBoard, planRobotMove, robotFrame,
  ROBOT_TIMING, ROBOT_TOTAL_MS, ROBOT_PHASES
} from "../js/handShadow.js";
import { hand, OPEN } from "./helpers/browser-stub.js";

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pinchRatio = (pts) => dist(pts[4], pts[8]) / dist(pts[0], pts[9]);
const CELL = 100;

test("cameraHandPoints: barmoq uchlari o'rtasi kursorga, kaft 1.15 katakka teng", () => {
  const pts = cameraHandPoints(hand(0.5, 0.5, OPEN), 300, 200, CELL);
  assert.ok(Math.abs((pts[4].x + pts[8].x) / 2 - 300) < 1e-6);
  assert.ok(Math.abs((pts[4].y + pts[8].y) / 2 - 200) < 1e-6);
  assert.ok(Math.abs(dist(pts[0], pts[9]) - 1.15 * CELL) < 1e-6);
});

test("pinchPose: 0 — ochiq, 1 — chimchilangan (tracking.js chegaralari bo'yicha)", () => {
  assert.ok(pinchRatio(pinchPose(0)) > 0.36);
  assert.ok(pinchRatio(pinchPose(1)) < 0.25);
  assert.ok(pinchRatio(pinchPose(0.5)) < pinchRatio(pinchPose(0)));
});

test("poseToBoard: chimchish nuqtasi (cx, cy) da; aylantirilganda bilak yuqorida", () => {
  const up = poseToBoard(pinchPose(1), 400, 400, CELL, false);
  const down = poseToBoard(pinchPose(1), 400, 400, CELL, true);
  [up, down].forEach((pts) => {
    assert.ok(Math.abs((pts[4].x + pts[8].x) / 2 - 400) < 1e-6);
    assert.ok(Math.abs((pts[4].y + pts[8].y) / 2 - 400) < 1e-6);
    assert.ok(Math.abs(dist(pts[0], pts[9]) - 1.15 * CELL) < 1e-6);
  });
  assert.ok(up[0].y > 400, "oddiy holatda bilak pastda");
  assert.ok(down[0].y < 400, "aylantirilganda bilak yuqorida (qo'l raqib tomonidan keladi)");
});

test("robotFrame: kirish -> ushlash -> olib borish -> qo'yish -> chiqish", () => {
  const plan = planRobotMove({ x: 50, y: 650 }, { x: 50, y: 450 }, CELL);
  assert.ok(plan.start.y < 0 && plan.end.y < 0, "qo'l taxtaning yuqori chetidan tashqarida boshlanadi va tugaydi");

  const f0 = robotFrame(plan, 0);
  assert.equal(f0.phase, "enter");
  assert.deepEqual({ x: f0.x, y: f0.y }, plan.start);
  assert.equal(f0.pinch, 0);

  const grab = robotFrame(plan, ROBOT_TIMING.enter);
  assert.equal(grab.phase, "grab");
  assert.deepEqual({ x: grab.x, y: grab.y }, plan.from);

  const mid = robotFrame(plan, ROBOT_TIMING.enter + ROBOT_TIMING.grab + ROBOT_TIMING.carry / 2);
  assert.equal(mid.phase, "carry");
  assert.equal(mid.carrying, true);
  assert.equal(mid.pinch, 1);
  assert.ok(mid.y < 650 && mid.y > 450);

  const rel = robotFrame(plan, ROBOT_TIMING.enter + ROBOT_TIMING.grab + ROBOT_TIMING.carry);
  assert.equal(rel.phase, "release");
  assert.deepEqual({ x: rel.x, y: rel.y }, plan.to);
  assert.equal(rel.carrying, false);

  const done = robotFrame(plan, ROBOT_TOTAL_MS);
  assert.equal(done.phase, "done");
  assert.deepEqual({ x: done.x, y: done.y }, plan.end);
  assert.deepEqual(ROBOT_PHASES, ["enter", "grab", "carry", "release", "exit", "done"]);
});
```

- [ ] **Step 2: Test yiqilishini ko'rish**

Run: `node --test tests/handShadow.test.js`
Expected: FAIL — `Cannot find module .../js/handShadow.js`

- [ ] **Step 3: `js/handShadow.js` ni yozish**

```js
// Taxta ustidagi qo'l "soyasi": o'yinchi qo'li (kamera nuqtalaridan) va kompyuter qo'li (tayyor shakldan),
// hamda kompyuter qo'li harakatining vaqt jadvali. DOM'ga bog'liq emas — tests/handShadow.test.js.
import { CAMERA_ASPECT, HAND_LINKS, PALM_POINTS, landmarkDistance } from "./tracking.js";

// Kaft uzunligi (bilak -> o'rta barmoq asosi) taxtada shuncha katakka teng chiziladi.
const PALM_CELLS = 1.15;

export const HAND_STYLES = {
  w: { palm: "rgba(255, 255, 255, 0.3)", outline: "rgba(0, 0, 0, 0.3)", line: "rgba(255, 255, 255, 0.8)" },
  b: { palm: "rgba(20, 20, 20, 0.28)", outline: "rgba(255, 255, 255, 0.35)", line: "rgba(25, 25, 25, 0.75)" },
  robot: { palm: "rgba(120, 150, 180, 0.32)", outline: "rgba(20, 35, 55, 0.45)", line: "rgba(205, 222, 240, 0.9)" }
};

// Kamera nuqtalari (0..1, ko'zgulanmagan kadr) -> taxtadagi piksellar. Barmoq uchlari o'rtasi (cx, cy) ga tushadi.
export function cameraHandPoints(lm, cx, cy, cell) {
  const palm = landmarkDistance(lm[0], lm[9]);
  if (palm < 1e-6) return null;
  const scale = (cell * PALM_CELLS) / palm;
  const ox = (lm[4].x + lm[8].x) / 2;
  const oy = (lm[4].y + lm[8].y) / 2;
  return lm.map((p) => ({
    x: cx - (p.x - ox) * CAMERA_ASPECT * scale,
    y: cy + (p.y - oy) * scale
  }));
}

// Kaft — yarim shaffof dog', barmoqlar — avval kontur, keyin asosiy chiziq.
export function paintHand(ctx, pts, cell, style) {
  ctx.beginPath();
  PALM_POINTS.forEach((i, k) => (k === 0 ? ctx.moveTo(pts[i].x, pts[i].y) : ctx.lineTo(pts[i].x, pts[i].y)));
  ctx.closePath();
  ctx.fillStyle = style.palm;
  ctx.fill();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  [[cell * 0.15, style.outline], [cell * 0.1, style.line]].forEach(([width, color]) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    HAND_LINKS.forEach(([a, b]) => {
      ctx.moveTo(pts[a].x, pts[a].y);
      ctx.lineTo(pts[b].x, pts[b].y);
    });
    ctx.stroke();
  });
}

// Kompyuter qo'li: bosh sahifadagi ko'rsatma rasmidagi chimchishga tayyor qo'l (800x600 kadr pikseli).
const BASE_POSE = [
  [430, 560], [372, 522], [330, 476], [306, 428], [300, 382],
  [392, 402], [372, 338], [350, 306], [326, 352],
  [442, 388], [450, 306], [455, 254], [460, 208],
  [490, 398], [504, 326], [511, 280], [517, 240],
  [532, 420], [552, 366], [562, 332], [570, 300]
];
const PINCH_MID = { x: 313, y: 367 };

// amount: 0 — barmoqlar ochiq, 1 — chimchilangan. Bosh va ko'rsatkich barmoq uchlari (va bitta bo'g'ini) siljiydi.
export function pinchPose(amount) {
  const a = Math.min(1, Math.max(0, amount));
  const spread = 2.2 + (0.12 - 2.2) * a;
  const pts = BASE_POSE.map(([x, y]) => ({ x, y }));
  [[4, 3], [8, 7]].forEach(([tip, joint]) => {
    const nx = PINCH_MID.x + (pts[tip].x - PINCH_MID.x) * spread;
    const ny = PINCH_MID.y + (pts[tip].y - PINCH_MID.y) * spread;
    pts[joint].x += (nx - pts[tip].x) * 0.45;
    pts[joint].y += (ny - pts[tip].y) * 0.45;
    pts[tip].x = nx;
    pts[tip].y = ny;
  });
  return pts;
}

// Shakl -> taxtadagi piksellar. rotate = true: 180° aylantiriladi (qo'l taxtaning yuqori tomonidan keladi).
export function poseToBoard(pose, cx, cy, cell, rotate) {
  const palm = Math.hypot(pose[0].x - pose[9].x, pose[0].y - pose[9].y);
  const scale = (cell * PALM_CELLS) / palm;
  const ox = (pose[4].x + pose[8].x) / 2;
  const oy = (pose[4].y + pose[8].y) / 2;
  const s = rotate ? -scale : scale;
  return pose.map((p) => ({ x: cx + (p.x - ox) * s, y: cy + (p.y - oy) * s }));
}

// Kompyuter yurishi bosqichlari (ms).
export const ROBOT_TIMING = { enter: 350, grab: 150, carry: 500, release: 120, exit: 300 };
const STEPS = ["enter", "grab", "carry", "release", "exit"];
export const ROBOT_PHASES = [...STEPS, "done"];
export const ROBOT_TOTAL_MS = STEPS.reduce((sum, p) => sum + ROBOT_TIMING[p], 0);

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
const lerpPt = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });

// Qo'l taxtaning yuqori chetidan (raqib tomoni) kiradi va o'sha tomonga qaytadi. Nuqtalar — taxta pikselida.
export function planRobotMove(fromPx, toPx, cell) {
  const off = -cell * 1.6;
  return {
    start: { x: fromPx.x, y: off },
    from: { x: fromPx.x, y: fromPx.y },
    to: { x: toPx.x, y: toPx.y },
    end: { x: toPx.x, y: off }
  };
}

// Animatsiya boshidan elapsed ms o'tgandagi holat: { phase, x, y, pinch (0..1), carrying }.
export function robotFrame(plan, elapsed) {
  let t = Math.max(0, elapsed);
  for (const phase of STEPS) {
    const d = ROBOT_TIMING[phase];
    if (t < d) {
      const k = t / d;
      if (phase === "enter") return { phase, ...lerpPt(plan.start, plan.from, ease(k)), pinch: 0, carrying: false };
      if (phase === "grab") return { phase, x: plan.from.x, y: plan.from.y, pinch: k, carrying: false };
      if (phase === "carry") return { phase, ...lerpPt(plan.from, plan.to, ease(k)), pinch: 1, carrying: true };
      if (phase === "release") return { phase, x: plan.to.x, y: plan.to.y, pinch: 1 - k, carrying: false };
      return { phase, ...lerpPt(plan.to, plan.end, ease(k)), pinch: 0, carrying: false };
    }
    t -= d;
  }
  return { phase: "done", x: plan.end.x, y: plan.end.y, pinch: 0, carrying: false };
}
```

- [ ] **Step 4: Yangi testlar o'tishini ko'rish**

Run: `node --test tests/handShadow.test.js`
Expected: 4 ta PASS.

- [ ] **Step 5: `main.js` dagi `drawHandShadows` ni yangi modulga o'tkazish**

`js/main.js` boshidagi `tracking.js` importidan `CAMERA_ASPECT`, `PALM_POINTS`, `landmarkDistance` ni olib tashlang (ular faqat `drawHandShadows` da ishlatilgan — `grep -n "CAMERA_ASPECT\|PALM_POINTS\|landmarkDistance" js/main.js` faqat import va 539–555-qatorlarni ko'rsatadi). `HAND_LINKS` qoladi (`drawSkeleton` ishlatadi). Import qatorlari ostiga qo'shing:

```js
import { HAND_STYLES, cameraHandPoints, paintHand } from "./handShadow.js";
```

`drawHandShadows` ichida `const cell = size / 8;` dan funksiya oxirigacha bo'lgan qismni almashtiring:

```js
  const cell = size / 8;
  const active = state.tracking;

  visible.forEach((t) => {
    const pts = cameraHandPoints(t.landmarks, t.smoothX, t.smoothY, cell);
    if (!pts) return;
    shadowCtx.globalAlpha = (state.mode === 2 && t !== active) ? 0.3 : 0.75;
    paintHand(shadowCtx, pts, cell, t.color === "b" ? HAND_STYLES.b : HAND_STYLES.w);
  });
  shadowCtx.globalAlpha = 1;
}
```

- [ ] **Step 6: Spec'da modul nomini yangilash**

`docs/superpowers/specs/2026-12-02-computer-opponent-design.md` da `otherHand.js` ning hamma uchrashuvlarini `handShadow.js` ga almashtiring, jadvaldagi vazifa matni: "Qo'l soyasi chizgichi: o'yinchi qo'li va kompyuter qo'li; kompyuter qo'li shakli va vaqt jadvali". `docs/superpowers/specs/2026-12-02-online-play-design.md` da ham `otherHand.js` → `handShadow.js`.

```bash
sed -i '' 's/otherHand\.js/handShadow.js/g' docs/superpowers/specs/2026-12-02-computer-opponent-design.md docs/superpowers/specs/2026-12-02-online-play-design.md
grep -n "handShadow" docs/superpowers/specs/*.md
```

- [ ] **Step 7: Hamma testlar**

Run: `node --test tests/`
Expected: hamma testlar PASS.

- [ ] **Step 8: Commit**

```bash
git add js/handShadow.js js/main.js tests/handShadow.test.js docs/superpowers/specs
git commit -m "Extract hand shadow painter into handShadow.js; add computer-hand pose and timeline

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Yurishlar ro'yxati (`state.moves`)

**Files:**
- Modify: `js/main.js` (`state` 96–127, `commitMove` 289–300, `resetGame` 315–326)
- Test: `tests/game.test.js`

- [ ] **Step 1: Failing test** — `tests/game.test.js` dagi `"mat bo'lganda..."` testidan keyin qo'shing:

```js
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
```

- [ ] **Step 2: Yiqilishini ko'rish**

Run: `node --test tests/game.test.js`
Expected: FAIL — `G.state.moves` `undefined`.

- [ ] **Step 3: Implementatsiya**

`js/main.js` importlariga qo'shing:

```js
import { moveToUci } from "./ai/uci.js";
```

`state` obyektida `enPassant: null,` dan keyin:

```js
  // O'yindagi barcha yurishlar UCI ko'rinishida ("e2e4", "e7e8q"): Stockfish va online sinxronlash uchun.
  moves: [],
```

`commitMove` ichida `state.board = applyMoveOnBoard(...)` qatoridan **oldin**:

```js
  state.moves.push(moveToUci(from, to, isPromotion ? promoType : null));
```

`resetGame` ichida `state.promotion = null;` dan keyin:

```js
  state.moves = [];
```

- [ ] **Step 4: Testlar**

Run: `node --test tests/`
Expected: hamma testlar PASS.

- [ ] **Step 5: Commit**

```bash
git add js/main.js tests/game.test.js
git commit -m "Record the game's moves as a UCI list

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Taxtani aylantirish (`state.orientation`)

**Files:**
- Modify: `js/main.js` (`initBoardDom`, `cursorToSquare`, `startGrab`, `snapToTarget`, `updateCursorAndHover`, `__test`)
- Test: `tests/game.test.js`

Ichki `board[row][col]` o'zgarmaydi. Ko'rsatish (display) koordinatasi va ichki koordinata o'rtasidagi o'tkazish `orient()` — o'z-o'ziga teskari funksiya (ikki marta qo'llansa asliga qaytadi), shuning uchun ikkala yo'nalishda ham shu ishlatiladi.

- [ ] **Step 1: Failing test** — `tests/game.test.js` ga (yurishlar testidan keyin):

```js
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
```

- [ ] **Step 2: Yiqilishini ko'rish**

Run: `node --test tests/game.test.js`
Expected: FAIL — `G.setOrientation is not a function`.

- [ ] **Step 3: Implementatsiya**

`state` obyektida `boardVersion: 0,` dan keyin:

```js
  // Taxtaning pastida turgan rang: "b" bo'lsa taxta 180° aylantirib ko'rsatiladi.
  orientation: "w",
```

`initBoardDom` ni to'liq almashtiring:

```js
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
```

`cursorToSquare` ni almashtiring va ostiga yangi yordamchi qo'shing:

```js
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
```

`startGrab` da quyidagini:

```js
  const cell = boardSizePx() / 8;
  const centerX = (col + 0.5) * cell;
  const centerY = (row + 0.5) * cell;
  state.drag.offsetX = centerX - state.tracking.smoothX;
  state.drag.offsetY = centerY - state.tracking.smoothY;
```

bunga almashtiring:

```js
  const center = squareCenterPx(row, col);
  state.drag.offsetX = center.x - state.tracking.smoothX;
  state.drag.offsetY = center.y - state.tracking.smoothY;
```

`snapToTarget` ichidagi tsiklni almashtiring:

```js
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
```

`updateCursorAndHover` da yoritish belgisi joyini almashtiring:

```js
    if (state.hoveredSquare) {
      const d = orient(state.hoveredSquare);
      hoverMarkEl.style.transform = "translate(" + (d.col * 100) + "%, " + (d.row * 100) + "%)";
      hoverMarkEl.style.display = "block";
    } else {
```

`uiStateKey` dagi `parts` ga `state.orientation` qo'shing:

```js
  const parts = [state.mode, state.turn, state.boardVersion, state.drag.active, state.promotion ? 1 : 0,
    state.gameOver, state.cameraOn, state.trackingError, state.showShadow, state.orientation];
```

`__test` obyektiga `setOrientation,` qo'shing.

- [ ] **Step 4: Testlar**

Run: `node --test tests/`
Expected: hamma testlar PASS.

- [ ] **Step 5: Commit**

```bash
git add js/main.js tests/game.test.js
git commit -m "Support a flipped board: display/inner square mapping, labels, cursor and snap

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Sozlamalar — raqib, rang, daraja (HTML, CSS, `main.js`)

**Files:**
- Modify: `index.html` (`.modes` fieldset'dan keyin; yuqori paneldagi `.mode-switch` va `#turnBadge`)
- Modify: `css/style.css` (`.mode-card .mode-desc` blokidan keyin; 424-qator atrofidagi mobil blok; `.mode-switch` bloklaridan keyin)
- Modify: `js/main.js` (`state`, `setMode`, `resetGame`, `boot`, `__test`)
- Test: `tests/game.test.js`

- [ ] **Step 1: Failing testlar** — `tests/game.test.js` oxiriga:

```js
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
```

- [ ] **Step 2: Yiqilishini ko'rish**

Run: `node --test tests/game.test.js`
Expected: FAIL — `G.setColorChoice is not a function`.

- [ ] **Step 3: `index.html`**

`</fieldset>` (`.modes` ning yopilishi) dan keyin qo'shing:

```html
      <div id="soloOptions" class="solo-options">
        <div class="opt-row" role="radiogroup" aria-label="Raqib">
          <span class="opt-label">Raqib</span>
          <button type="button" class="opt" data-opponent="self" role="radio" aria-checked="true">O‘zim</button>
          <button type="button" class="opt" data-opponent="computer" role="radio" aria-checked="false">Kompyuter</button>
        </div>
        <div class="opt-row computer-only" role="radiogroup" aria-label="Rangingiz">
          <span class="opt-label">Rangingiz</span>
          <button type="button" class="opt" data-color="w" role="radio" aria-checked="true">Oq</button>
          <button type="button" class="opt" data-color="b" role="radio" aria-checked="false">Qora</button>
          <button type="button" class="opt" data-color="random" role="radio" aria-checked="false">Tasodifiy</button>
        </div>
        <div class="opt-row computer-only" role="radiogroup" aria-label="Kompyuter darajasi">
          <span class="opt-label">Daraja</span>
          <button type="button" class="opt opt-level" data-level="1" role="radio" aria-checked="false">1</button>
          <button type="button" class="opt opt-level" data-level="2" role="radio" aria-checked="true">2</button>
          <button type="button" class="opt opt-level" data-level="3" role="radio" aria-checked="false">3</button>
          <button type="button" class="opt opt-level" data-level="4" role="radio" aria-checked="false">4</button>
          <button type="button" class="opt opt-level" data-level="5" role="radio" aria-checked="false">5</button>
        </div>
      </div>
```

Yuqori paneldagi `.mode-switch` ichidagi ikki tugmani almashtiring:

```html
          <button type="button" data-play="self" class="selected">1 kishi</button>
          <button type="button" data-play="computer">Kompyuter</button>
          <button type="button" data-play="two">2 kishi</button>
```

`#turnBadge` `</div>` dan keyin qo'shing:

```html
      <span id="opponentTag" class="opponent-tag" hidden></span>
```

- [ ] **Step 4: `css/style.css`**

`.mode-card .mode-desc { ... }` blokidan keyin:

```css
/* Bir kishi: raqib, rang va daraja tanlovi */
.solo-options {
  margin: 14px 0 0;
  display: grid;
  gap: 10px;
}

body[data-mode="2"] .solo-options,
body:not([data-opponent="computer"]) .computer-only {
  display: none;
}

.opt-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.opt-label {
  min-width: 84px;
  font-size: 14px;
  font-weight: 700;
  color: #5a4632;
}

.opt {
  padding: 7px 14px;
  border-radius: 10px;
  border: 2px solid #c9a67e;
  background: #fbf6ec;
  color: #1c1712;
  font-size: 14.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}

.opt:hover {
  border-color: #7b4a29;
}

.opt.selected {
  border-color: #2a1810;
  background: #2a1810;
  color: #f1dfbf;
}

.opt-level {
  min-width: 40px;
  padding: 7px 0;
}
```

Mobil blokda `.modes { order: 3; margin-top: 0; }` qatoridan keyin:

```css
  .solo-options { order: 3; }
```

`.mode-switch button.selected { ... }` blokidan keyin:

```css
.opponent-tag {
  flex: none;
  padding: 4px 10px;
  border-radius: 999px;
  background: #f1e4cc;
  color: #5a4632;
  font-size: 13px;
  font-weight: 700;
}

.opponent-tag[hidden] {
  display: none;
}
```

- [ ] **Step 5: `js/main.js`**

Importga qo'shing (Task 5 dagi qatorni kengaytiring):

```js
import { moveToUci, clampLevel } from "./ai/uci.js";
```

Element ro'yxatiga (`const turnText = ...` dan keyin):

```js
const opponentTagEl = document.getElementById("opponentTag");
```

`state` da `mode: 1,` dan keyin:

```js
  // Bir kishilik rejimda raqib: "self" — o'yinchi ikkala tomon uchun, "computer" — Stockfish.
  opponent: "self",
  colorChoice: "w",   // "w" | "b" | "random" — o'yinchi tanlovi
  humanColor: "w",    // shu o'yinda o'yinchining haqiqiy rangi
  level: 2,
```

`setText` funksiyasidan keyin qo'shing:

```js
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
  if (play === "two") {
    setMode(2);
    return;
  }
  setMode(1);
  setOpponent(play === "computer" ? "computer" : "self");
}
```

`resetGame` ni to'liq almashtiring:

```js
function resetGame() {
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
}
```

`setMode` ichidagi tugmalar tsiklini:

```js
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    if (btn === document.body) return;
    const selected = Number(btn.dataset.mode) === state.mode;
    btn.classList.toggle("selected", selected);
    if (btn.hasAttribute("aria-checked")) btn.setAttribute("aria-checked", String(selected));
  });
```

bunga almashtiring:

```js
  setOrientation(isComputerGame() ? state.humanColor : "w");
  updateSelectionUi();
```

`boot` dagi

```js
  setMode(1);
  updateGameStateFlags();
  renderBoard();
  updateStatusLine();
```

ni almashtiring (saqlangan rang darhol qo'llanishi uchun `resetGame` chaqiriladi):

```js
  loadSettings();
  setMode(1);
  resetGame();
```

`boot` dagi `button[data-mode]` tinglovchisidan keyin qo'shing:

```js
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
```

`uiStateKey` dagi `parts` ga `state.opponent, state.level` qo'shing. `__test` obyektiga `setOpponent, setColorChoice, setLevel, setPlay,` qo'shing.

- [ ] **Step 6: Testlar**

Run: `node --test tests/`
Expected: hamma testlar PASS.

- [ ] **Step 7: Commit**

```bash
git add index.html css/style.css js/main.js tests/game.test.js
git commit -m "Add opponent, colour and level settings for one-player mode

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Kompyuter navbati va "kompyuter qo'li" animatsiyasi

**Files:**
- Modify: `js/main.js`
- Test: `tests/game.test.js`

Oqim: o'yinchi yuradi → `commitMove` → `maybeStartComputerTurn()` → `computer.requestMove(state.moves, state.level)` → javob `uciToMove` bilan tekshiriladi → `startRobotMove` → har kadrda `updateRobot(ts)` → "release" bosqichida `commitMove` → qo'l chiqib ketadi. So'rov raqami (`computerReq`) eskirgan javoblarni tashlaydi.

- [ ] **Step 1: Failing testlar** — `tests/game.test.js` oxiriga:

```js
// ---------- Kompyuterga qarshi ----------
function fakeComputer(replies) {
  return {
    calls: [],
    cancelled: 0,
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

test("kompyuter: noqonuniy javob qabul qilinmaydi", async () => {
  const fake = fakeComputer(["e2e4"]);
  startComputerGame(fake, "w");
  soloMove("d2", "d4");
  await flush();
  assert.equal(G.state.robot, null);
  assert.equal(G.state.turn, "b");
  assert.match(G.state.computerError, /noto‘g‘ri yurish/);
  endComputerGame();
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
```

- [ ] **Step 2: Yiqilishini ko'rish**

Run: `node --test tests/game.test.js`
Expected: FAIL — `G.setComputerFactory is not a function`.

- [ ] **Step 3: Importlar va holat**

`js/main.js` importlarini yangilang:

```js
import { moveToUci, uciToMove, clampLevel } from "./ai/uci.js";
import { createComputer } from "./ai/computer.js";
import {
  HAND_STYLES, cameraHandPoints, paintHand,
  pinchPose, poseToBoard, planRobotMove, robotFrame, ROBOT_PHASES
} from "./handShadow.js";
```

`state` da `level: 2,` dan keyin:

```js
  thinking: false,      // Stockfish hozir o'ylayapti
  robot: null,          // kompyuter qo'li animatsiyasi: { plan, startTs, move, piece, phase, frame }
  computerError: "",
  slide: null,
```

(`slide` Task 9 da ishlatiladi; hozir `null` bo'lib turadi.)

- [ ] **Step 4: Kompyuter boshqaruvi** — `setPlay` funksiyasidan keyin qo'shing:

```js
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

function maybeStartComputerTurn() {
  if (!isComputerGame() || isHumanTurn() || state.gameOver) return;
  if (state.phase !== "game" || state.thinking || state.robot) return;
  computerReq += 1;
  const reqId = computerReq;
  state.thinking = true;
  getComputer().requestMove(state.moves, state.level).then((uci) => {
    if (reqId !== computerReq) return;
    state.thinking = false;
    if (!uci) return;
    const move = uciToMove(state.board, positionCtx(), uci, state.turn);
    if (!move) {
      console.error("Stockfish noqonuniy yurish qaytardi:", uci);
      state.computerError = "Kompyuter noto‘g‘ri yurish qaytardi (" + uci + ")";
      return;
    }
    startRobotMove(move);
  }).catch((err) => {
    if (reqId !== computerReq) return;
    console.error("Kompyuter dvijogi xatosi:", err);
    state.thinking = false;
    computer = null;
    state.opponent = "self";
    saveSettings();
    state.computerError = "Kompyuter dvijogini yuklab bo‘lmadi — «O‘zim» rejimiga o‘tildi";
    updateSelectionUi();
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
```

- [ ] **Step 5: Mavjud funksiyalarga ulash**

`commitMove` oxiriga (`playMoveSound(...)` dan keyin):

```js
  maybeStartComputerTurn();
```

`resetGame` boshiga (`cancelGrab();` dan oldin):

```js
  cancelComputer();
  state.computerError = "";
```

`resetGame` oxiriga (`updateStatusLine();` dan keyin):

```js
  maybeStartComputerTurn();
```

`setMode` da `cancelGrab();` dan oldin `cancelComputer();`, `updateStatusLine();` dan keyin `maybeStartComputerTurn();` qo'shing.

`enterGame` oxiriga (`lastUiKey = "";` dan keyin):

```js
  maybeStartComputerTurn();
```

`updateInteractionTransitions` da `if (state.gameOver) {` ni almashtiring:

```js
  // O'yin tugagan yoki kompyuter navbati: o'yinchi dona ushlay olmaydi.
  if (state.gameOver || !isHumanTurn()) {
```

`choosePromotionAtCursor`, `startGrab` o'zgarmaydi (navbat tekshiruvi yuqorida).

`updateCursorAndHover` da kursor xiraligini:

```js
    t.cursorEl.classList.toggle("inactive", (state.mode === 2 && t !== active) || !isHumanTurn());
```

`updateCursorAndHover` oxiridagi `dragPiece` blokini to'liq almashtiring:

```js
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
```

`renderBoard` da yashirish shartini:

```js
    const isOrigin = Boolean(originSq && originSq.row === row && originSq.col === col);
    const robotLifted = robotCarrying() && state.robot.move.from.row === row && state.robot.move.from.col === col;
    const hiddenByDrag = (state.drag.active && isOrigin) || robotLifted;
```

`drawHandShadows` boshidagi imzo hisobini almashtiring:

```js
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
```

va `drawHandShadows` oxirida `shadowCtx.globalAlpha = 1;` dan **oldin**:

```js
  if (robot) {
    shadowCtx.globalAlpha = 0.85;
    paintHand(shadowCtx, poseToBoard(pinchPose(robot.pinch), robot.x, robot.y, cell, true), cell, HAND_STYLES.robot);
  }
```

`animationLoop` da `updateCursorAndHover(ts);` dan **oldin**:

```js
  updateRobot(ts);
```

`animationLoop` dagi "faqat o'zgarganda chizish" blokini almashtiring — kompyuter qo'li harakatlanayotganda faqat soya qatlami har kadrda yangilanadi (u o'z imzosi bilan keshlanadi), taxta esa faqat bosqich almashganda qayta chiziladi:

```js
  const key = uiStateKey();
  if (key !== lastUiKey) {
    lastUiKey = key;
    drawHandShadows();
    renderBoard();
    updateStatusLine();
  } else if (state.robot) {
    drawHandShadows();
  }
```

va `uiStateKey` ni almashtiring:

```js
function uiStateKey() {
  const parts = [state.mode, state.turn, state.boardVersion, state.drag.active, state.promotion ? 1 : 0,
    state.gameOver, state.cameraOn, state.trackingError, state.showShadow, state.orientation,
    state.opponent, state.level, state.thinking, state.computerError,
    state.robot ? state.robot.phase : ""];
  trackersInUse().forEach((t) => parts.push(t.resultSeq, t.handDetected, t.pinch));
  return parts.join("|");
}
```

- [ ] **Step 6: Holat qatori va nosozlik paneli**

`updateStatusLine` da `if (state.promotion) {` dan **oldin**:

```js
  if (isComputerGame() && !state.gameOver && !isHumanTurn()) {
    text = (state.thinking ? "Kompyuter o‘ylayapti…" : "Kompyuter yurmoqda…") + " | " + text;
  }
  if (state.computerError) text += " | " + state.computerError;
```

`updateDebugPanel` dagi `lines` massivining birinchi elementidan keyin:

```js
    "Raqib: " + (isComputerGame() ? "kompyuter, " + state.level + "-daraja, siz — " + colorName(state.humanColor) : "o‘zim"),
```

- [ ] **Step 7: Test eksporti**

`__test` obyektiga qo'shing: `setComputerFactory, maybeStartComputerTurn, updateRobot,`.

- [ ] **Step 8: Testlar**

Run: `node --test tests/`
Expected: hamma testlar PASS.

- [ ] **Step 9: Commit**

```bash
git add js/main.js tests/game.test.js
git commit -m "Play against Stockfish: computer turn, stale-reply guard, animated computer hand

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Rokirovkada rux sirpanishi

**Files:**
- Modify: `js/main.js` (`commitMove`, `renderBoard`)
- Test: `tests/game.test.js`

- [ ] **Step 1: Failing test** — `tests/game.test.js` ga (aylantirish testidan keyin):

```js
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
```

- [ ] **Step 2: Yiqilishini ko'rish**

Run: `node --test tests/game.test.js`
Expected: FAIL — `G.state.slide` `undefined` (yoki `G.renderBoard is not a function`).

- [ ] **Step 3: Implementatsiya**

`commitMove` da `state.board = applyMoveOnBoard(...)` dan keyin:

```js
  if (to.castle) {
    // Rux shohdan keyin o'zi sirpanib boradi (renderBoard'da Web Animations bilan).
    state.slide = to.castle === "K"
      ? { from: { row: from.row, col: 7 }, to: { row: from.row, col: 5 } }
      : { from: { row: from.row, col: 0 }, to: { row: from.row, col: 3 } };
  }
```

`renderBoard` oxiriga (`squareEls.forEach(...)` dan keyin):

```js
  if (state.slide) {
    animateSlide(state.slide);
    state.slide = null;
  }
```

`renderBoard` dan keyin yangi funksiya:

```js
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
```

`__test` obyektiga `renderBoard,` qo'shing.

- [ ] **Step 4: Testlar**

Run: `node --test tests/`
Expected: hamma testlar PASS.

- [ ] **Step 5: Commit**

```bash
git add js/main.js tests/game.test.js
git commit -m "Slide the rook into place when castling

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Inglizcha bo'lim**

"✨ Features" jadvalidagi `👥 Modes` qatoridan keyin:

```markdown
| 🤖 Computer | **1 player → Computer:** play White, Black or a random side against Stockfish 19, five levels; the computer moves with its own animated hand |
```

"🧰 Tech stack" jadvalidagi `Chess engine` qatoridan keyin:

```markdown
| Computer opponent | [Stockfish 19](https://stockfishchess.org) lite, single-threaded WASM, in a Web Worker (`vendor/stockfish/`, GPL-3.0) |
```

"📁 Project structure" daraxtida `js/` ichiga `engine.js` dan keyin:

```
│   ├── ai/uci.js       # Levels and move <-> UCI conversion (pure)
│   ├── ai/computer.js  # Talks to Stockfish in a Web Worker
│   ├── handShadow.js   # Hand shadow painter and the computer's hand
```

va `serve.py` qatoridan oldin:

```
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), unmodified, with its licence
```

Test soni: `node --test tests/` natijasidagi `# pass` sonini "Tests" qatoriga yozing.

- [ ] **Step 2: O'zbekcha bo'lim**

"✨ Xususiyatlar" jadvalidagi `👥 Rejimlar` qatoridan keyin:

```markdown
| 🤖 Kompyuter | **1 kishi → Kompyuter:** oq, qora yoki tasodifiy rangda Stockfish 19 ga qarshi, 5 daraja; kompyuter o'z "qo'li" bilan yuradi |
```

"🧰 Texnologiyalar" jadvalidagi `Shaxmat dvigateli` qatoridan keyin:

```markdown
| Kompyuter raqib | [Stockfish 19](https://stockfishchess.org) lite, bir oqimli WASM, Web Worker ichida (`vendor/stockfish/`, GPL-3.0) |
```

"📁 Loyiha tuzilishi" daraxtida `engine.js` dan keyin:

```
│   ├── ai/uci.js       # darajalar va yurish <-> UCI (toza funksiyalar)
│   ├── ai/computer.js  # Web Worker'dagi Stockfish bilan suhbat
│   ├── handShadow.js   # qo'l soyasi va kompyuter qo'li
```

va `serve.py` dan oldin:

```
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), o'zgartirilmagan, litsenziyasi bilan
```

"Testlar" qatoridagi sonni yangilang.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "README: computer opponent, Stockfish licence, new modules

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Brauzerda tekshirish

**Files:** —

- [ ] **Step 1: `.claude/launch.json`** (yo'q bo'lsa yarating; `.claude/` `.gitignore` da — commit qilinmaydi)

```json
{
  "version": "0.0.1",
  "configurations": [
    { "name": "cvchess", "runtimeExecutable": "python3", "runtimeArgs": ["serve.py"], "port": 8000 }
  ]
}
```

- [ ] **Step 2: Serverni ishga tushirib, Stockfish yuklanishini tekshirish**

`preview_start {name: "cvchess"}`, so'ng sahifada (javascript_tool):

```js
await new Promise((resolve) => {
  const w = new Worker("vendor/stockfish/stockfish-19-lite-single.js");
  const lines = [];
  w.onmessage = (e) => { lines.push(String(e.data)); if (String(e.data).startsWith("bestmove")) { w.terminate(); resolve(lines.slice(-3)); } };
  w.postMessage("uci"); w.postMessage("isready"); w.postMessage("position startpos"); w.postMessage("go movetime 300");
});
```

Kutiladi: oxirgi satr `bestmove ....`. Tarmoq so'rovlarida `.wasm` — 200, `application/wasm`. Konsolda xato yo'q.

- [ ] **Step 3: Interfeys**

- Bosh sahifa: "Bir kishi" → "Raqib" qatori ko'rinadi; "Kompyuter" bosilganda "Rangingiz" va "Daraja" qatorlari chiqadi; "Ikki kishi" tanlanganda hammasi yashirinadi. Skrinshot.
- Sahifani yangilang — tanlovlar saqlanib qolgan.
- Yuqori panel: "1 kishi / Kompyuter / 2 kishi", kompyuter rejimida "Kompyuter · N-daraja" yorlig'i.

- [ ] **Step 4: Kamerasiz o'yin oqimi** (javascript_tool orqali `import("/js/main.js")` qilinmaydi — modul allaqachon yuklangan; tekshiruv qo'lda kamera bilan bo'ladi). Foydalanuvchiga quyidagilarni haqiqiy kamera bilan sinab ko'rish uchun ro'yxat bering:
  1. Kompyuter + Oq + 1-daraja: e2-e4 → "Kompyuter o'ylayapti…" → kulrang-ko'k qo'l yuqoridan kirib, donani olib borib qo'yadi.
  2. Qora tanlanganda taxta aylangan, harflar `h…a`, raqamlar `1…8` tartibida; kompyuter birinchi yuradi.
  3. Rokirovka qilganda rux sirpanadi.
  4. D-panel: "Qo‘l modeli" fps kompyuter o'ylayotganda va qo'l harakatlanayotganda sezilarli tushmaydi; "Raqib" qatori to'g'ri.
  5. 5-darajada bir necha yurish — har biri ~1 s o'ylash + ~1.4 s animatsiya.
  6. O'yin o'rtasida "Yangi o'yin" — kompyuter qo'li yo'qoladi, taxta boshlang'ich holatda.

- [ ] **Step 5: Yakuniy testlar**

Run: `node --test tests/`
Expected: hamma testlar PASS.
