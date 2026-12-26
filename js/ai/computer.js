// Stockfish (vendor/stockfish) bilan UCI orqali gaplashadi. Dvijok o'z Web Worker'ida ishlaydi,
// shuning uchun o'ylash vaqtida qo'l kuzatuvi sekinlashmaydi. Worker warmup() yoki birinchi so'rovda yaratiladi.
import { levelOptions, positionCommand, parseBestMove } from "./uci.js";

export const ENGINE_URL = "vendor/stockfish/stockfish-19-lite-single.js";
export const ENGINE_WASM_URL = "vendor/stockfish/stockfish-19-lite-single.wasm";
export const ENGINE_TIMEOUT_MS = 10000;
const WASM_TIMEOUT_MS = 60000;
const WASM_RETRY_MS = 1500;

class EngineTimeout extends Error {}

// .wasm ni o'zimiz yuklaymiz: Stockfish uni Worker ichida topa olmasa, hech qanday xato hodisasi bermaydi va
// o'yinchi daqiqalab "o'ylayapti" yozuviga qarab o'tirardi. Bitta qayta urinishdan keyin — aniq xato.
export async function fetchEngineWasm({
  url = ENGINE_WASM_URL, fetchFn = globalThis.fetch, timeoutMs = WASM_TIMEOUT_MS, retryMs = WASM_RETRY_MS
} = {}) {
  for (let attempt = 1; ; attempt += 1) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetchFn(url, { signal: ctl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return new Blob([await res.arrayBuffer()], { type: "application/wasm" });
    } catch (err) {
      // Muddat tugagan bo'lsa qayta urinmaymiz: o'yinchi yana shuncha kutib qolardi.
      if (attempt >= 2 || ctl.signal.aborted) throw new Error("Stockfish yuklanmadi: " + ((err && err.message) || err));
    } finally {
      clearTimeout(timer);
    }
    await new Promise((resolve) => setTimeout(resolve, retryMs));
  }
}

let wasmUrl = null;

// Yuklangan .wasm manzili Worker'ga "#" orqali beriladi (stockfish.js uni location.hash dan o'qiydi).
async function loadEngineWorker() {
  if (!wasmUrl) wasmUrl = URL.createObjectURL(await fetchEngineWasm());
  return new Worker(ENGINE_URL + "#" + encodeURIComponent(wasmUrl));
}

export function createComputer({
  // Worker yoki Worker va'dasi qaytaradi.
  createWorker = loadEngineWorker,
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
  let generation = 0;     // stopWorker() dan keyin eski yuklanish natijasi ishlatilmasin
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
    generation += 1;
  }

  function attach(w) {
    worker = w;
    worker.onmessage = (e) => {
      String(e && e.data != null ? e.data : "").split("\n").forEach((l) => onLine(l.trim()));
    };
    worker.onerror = (e) => {
      const err = new Error("Stockfish yuklanmadi" + (e && e.message ? ": " + e.message : ""));
      stopWorker();
      failAll(err);
    };
  }

  async function handshake() {
    const uciok = waitFor((l) => l === "uciok", handshakeTimeoutMs);
    send("uci");
    await uciok;
    send("setoption name Hash value 16");
    const readyok = waitFor((l) => l === "readyok", handshakeTimeoutMs);
    send("isready");
    await readyok;
  }

  function start() {
    if (started) return started;
    const mine = generation;
    const made = createWorker();
    if (made && typeof made.then === "function") {
      started = made.then((w) => {
        if (generation !== mine) {
          // Yuklanish paytida dvijok kerak bo'lmay qoldi.
          if (w.terminate) w.terminate();
          throw new Error("Stockfish to'xtatildi");
        }
        attach(w);
        return handshake();
      });
    } else {
      attach(made);
      started = handshake();
    }
    started.catch(() => {
      if (generation === mine) stopWorker();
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
