// Stockfish suhbati testlari: haqiqiy dvijok o'rniga buyruqlarni yozib boradigan soxta Worker.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createComputer, fetchEngineWasm } from "../js/ai/computer.js";

// silentWorkers — dastlabki shuncha Worker hech narsa javob bermaydi (osilib qolgan dvijok).
function fakeEngine({ best = "e7e5", silentWorkers = 0, failOnCreate = false, goDelay = 1, uciDelay = 1 } = {}) {
  const engine = { workers: [], sent: [] };
  engine.create = () => {
    const w = {
      terminated: false,
      postMessage(cmd) {
        engine.sent.push(cmd);
        if (engine.workers.indexOf(w) < silentWorkers) return;
        const reply = (text, ms = 1) => setTimeout(() => w.onmessage && w.onmessage({ data: text }), ms);
        const bestLine = "info depth 5 score cp 20\nbestmove " + best + " ponder g1f3";
        if (cmd === "uci") reply("id name Stockfish 19\nuciok", uciDelay);
        if (cmd === "isready") reply("readyok");
        if (cmd.startsWith("go ")) w.pending = reply(bestLine, goDelay);
        // Haqiqiy Stockfish kabi: "stop" kelsa, kutilayotgan qidiruv darhol bestmove qaytaradi.
        if (cmd === "stop" && w.pending) {
          clearTimeout(w.pending);
          w.pending = null;
          reply(bestLine);
        }
      },
      terminate() { w.terminated = true; clearTimeout(w.pending); }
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

test("dispose(): Worker to'xtatiladi, keyingi so'rov yangi Worker yaratadi", async () => {
  const e = fakeEngine();
  const c = createComputer({ createWorker: e.create });
  await c.requestMove([], 1);
  c.dispose();
  assert.equal(e.workers[0].terminated, true);
  await c.requestMove([], 1);
  assert.equal(e.workers.length, 2);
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

// "go" yuborilguncha kutadi.
async function untilGo(e) {
  while (!e.sent.some((s) => s.startsWith("go "))) await new Promise((r) => setTimeout(r, 1));
}

test("qidiruv paytida yangi so'rov: stop yuboriladi, eskisi null", async () => {
  const e = fakeEngine({ goDelay: 100 });
  const c = createComputer({ createWorker: e.create });
  const a = c.requestMove([], 1);
  await untilGo(e);
  const b = c.requestMove(["e2e4"], 1);
  assert.ok(e.sent.includes("stop"));
  assert.equal(await a, null);
  assert.equal(await b, "e7e5");
});

test("qidiruv paytida cancel(): stop yuboriladi, so'rov null", async () => {
  const e = fakeEngine({ goDelay: 100 });
  const c = createComputer({ createWorker: e.create });
  const a = c.requestMove([], 1);
  await untilGo(e);
  c.cancel();
  assert.ok(e.sent.includes("stop"));
  assert.equal(await a, null);
});

test("qo'l siqishuv paytida cancel(): qidiruv boshlanmaydi", async () => {
  const e = fakeEngine({ uciDelay: 20 });
  const c = createComputer({ createWorker: e.create });
  const a = c.requestMove([], 1);
  while (!e.sent.includes("uci")) await new Promise((r) => setTimeout(r, 1));
  c.cancel();
  assert.equal(await a, null);
  assert.equal(e.sent.filter((s) => s.startsWith("go ")).length, 0);
});

test("qidiruv paytida onerror: xato, keyingi so'rov yangi Worker bilan ishlaydi", async () => {
  const e = fakeEngine({ goDelay: 100 });
  const c = createComputer({ createWorker: e.create });
  const a = c.requestMove([], 1);
  await untilGo(e);
  e.workers[0].onerror({ message: "crash" });
  await assert.rejects(a, /Stockfish yuklanmadi/);
  const b = c.requestMove([], 1);
  assert.equal(await b, "e7e5");
  assert.equal(e.workers.length, 2);
});

test("warmup(): dvijok oldindan yuklanadi, qidiruv boshlanmaydi, keyingi so'rov qayta yuklamaydi", async () => {
  const e = fakeEngine();
  const c = createComputer({ createWorker: e.create });
  await c.warmup();
  assert.deepEqual(e.sent, ["uci", "setoption name Hash value 16", "isready"]);
  assert.equal(await c.requestMove([], 1), "e7e5");
  assert.equal(e.workers.length, 1);
  assert.equal(e.sent.filter((s) => s === "uci").length, 1);
});

test("warmup(): yuklanmasa ham xato tashlamaydi, keyingi so'rov yangi Worker bilan urinib, xatoni o'zi qaytaradi", async () => {
  const e = fakeEngine({ failOnCreate: true, silentWorkers: 99 });
  const c = createComputer({ createWorker: e.create });
  await c.warmup();
  assert.equal(e.workers.length, 1);
  await assert.rejects(c.requestMove([], 1), /Stockfish yuklanmadi/);
  assert.equal(e.workers.length, 2);
});

test("sekin yuklanish: qo'l siqishuvga qidiruvdan ko'proq vaqt beriladi", async () => {
  const e = fakeEngine({ uciDelay: 60 });
  const c = createComputer({ createWorker: e.create, timeoutMs: 30 });
  assert.equal(await c.requestMove([], 1), "e7e5");
  assert.equal(e.workers.length, 1);
});

test("Worker va'dasi: yuklanib bo'lgach ishlaydi", async () => {
  const e = fakeEngine();
  const c = createComputer({ createWorker: async () => e.create() });
  assert.equal(await c.requestMove([], 1), "e7e5");
  assert.equal(await c.requestMove([], 1), "e7e5");
  assert.equal(e.workers.length, 1);
});

test("dvijok fayli yuklanmasa: xato darhol keladi, keyingi so'rov yana urinadi", async () => {
  const e = fakeEngine();
  let calls = 0;
  const c = createComputer({
    createWorker: async () => {
      calls += 1;
      if (calls === 1) throw new Error("Stockfish yuklanmadi: HTTP 404");
      return e.create();
    }
  });
  await assert.rejects(c.requestMove([], 1), /Stockfish yuklanmadi: HTTP 404/);
  assert.equal(await c.requestMove([], 1), "e7e5");
  assert.equal(calls, 2);
});

test("yuklanish paytida dispose(): kech kelgan Worker to'xtatiladi", async () => {
  const e = fakeEngine();
  let ready;
  const c = createComputer({ createWorker: () => new Promise((r) => { ready = () => r(e.create()); }) });
  const a = c.requestMove([], 1);
  await new Promise((r) => setTimeout(r, 5));
  c.dispose();
  ready();
  await assert.rejects(a, /to'xtatildi/);
  assert.equal(e.workers[0].terminated, true);
});

test("fetchEngineWasm: bitta qayta urinish, keyin aniq xato", async () => {
  const answers = [{ ok: false, status: 503 }, { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }];
  const blob = await fetchEngineWasm({ fetchFn: async () => answers.shift(), retryMs: 1 });
  assert.equal(blob.type, "application/wasm");
  let calls = 0;
  const failing = async () => { calls += 1; throw new TypeError("Failed to fetch"); };
  await assert.rejects(fetchEngineWasm({ fetchFn: failing, retryMs: 1 }), /Stockfish yuklanmadi: Failed to fetch/);
  assert.equal(calls, 2);
});

test("fetchEngineWasm: javob kelmasa muddat tugaydi", async () => {
  const hang = (_url, { signal }) => new Promise((_r, reject) => {
    signal.addEventListener("abort", () => reject(new Error("vaqt tugadi")));
  });
  await assert.rejects(fetchEngineWasm({ fetchFn: hang, timeoutMs: 10, retryMs: 1 }), /vaqt tugadi/);
});
