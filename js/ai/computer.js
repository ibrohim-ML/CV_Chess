// Stockfish (vendor/stockfish) bilan UCI orqali gaplashadi. Dvijok o'z Web Worker'ida ishlaydi,
// shuning uchun o'ylash vaqtida qo'l kuzatuvi sekinlashmaydi. Worker warmup() yoki birinchi so'rovda yaratiladi.
import { levelOptions, positionCommand, parseBestMove } from "./uci.js";

export const ENGINE_URL = "vendor/stockfish/stockfish-19-lite-single.js";
export const ENGINE_TIMEOUT_MS = 10000;

class EngineTimeout extends Error {}

export function createComputer({
  createWorker = () => new Worker(ENGINE_URL),
  timeoutMs = ENGINE_TIMEOUT_MS,
  // Birinchi ishga tushishda 1.8 MB .wasm yuklanadi va kompilyatsiya qilinadi: sekin internetda bunga
  // bitta yurishdan ancha ko'p vaqt kerak bo'ladi.
  handshakeTimeoutMs = timeoutMs * 6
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

  function waitFor(pred, ms = timeoutMs) {
    return new Promise((resolve, reject) => {
      const w = { pred, resolve, reject, timer: null };
      w.timer = setTimeout(() => {
        waiters = waiters.filter((x) => x !== w);
        reject(new EngineTimeout("Stockfish javob bermadi"));
      }, ms);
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
      const uciok = waitFor((l) => l === "uciok", handshakeTimeoutMs);
      send("uci");
      await uciok;
      send("setoption name Hash value 16");
      const readyok = waitFor((l) => l === "readyok", handshakeTimeoutMs);
      send("isready");
      await readyok;
    })();
    started.catch(() => {
      if (worker === mine) stopWorker();
    });
    return started;
  }

  async function search(id, moves, level) {
    await start();
    if (id !== seq) return null; // handshake paytida bekor qilindi: qidirmaymiz
    const { skill, movetime } = levelOptions(level);
    send("setoption name Skill Level value " + skill);
    send(positionCommand(moves));
    const best = waitFor((l) => l.startsWith("bestmove"));
    searching = true;
    send("go movetime " + movetime);
    try {
      const line = await best;
      return id === seq ? parseBestMove(line) : null; // eskirgan qidiruv natijasi tashlanadi
    } finally {
      searching = false;
    }
  }

  async function run(id, moves, level) {
    if (id !== seq) return null;
    try {
      return await search(id, moves, level);
    } catch (err) {
      if (!(err instanceof EngineTimeout)) throw err;
      // Dvijok osilib qoldi: Worker'ni almashtirib, bir marta qayta urinamiz.
      stopWorker();
      if (id !== seq) return null;
      return search(id, moves, level);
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

  // Dvijok kerak emas: Worker to'xtatiladi, kutilayotgan natija tashlanadi.
  // Dvijokni oldindan yuklab qo'yadi (kompyuter o'yini tanlanganda), kompyuterning birinchi yurishi kechikmasin.
  // Xato bo'lsa jim qoladi: keyingi requestMove yangi Worker bilan qayta urinadi va xatoni o'zi xabar qiladi.
  function warmup() {
    return Promise.resolve().then(start).then(() => {}, () => {});
  }

  function dispose() {
    seq += 1;
    stopWorker();
  }

  return { requestMove, cancel, warmup, dispose };
}
