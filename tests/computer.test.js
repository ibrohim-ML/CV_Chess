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
