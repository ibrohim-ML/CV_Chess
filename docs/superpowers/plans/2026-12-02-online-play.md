# Online o'yin (do'st bilan masofadan) — implementatsiya rejasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Maqsad:** "Ikki kishi" rejimida "Bir kamerada"dan tashqari **Online** variant: o'yinchi havola orqali do'stini taklif qiladi, har kim o'z kompyuterida, o'z kamerasi va bitta qo'li bilan o'z rangini o'ynaydi; do'stning yurishlari va jonli qo'l skeleti soyasi taxtada ko'rinadi, video yuborilmaydi.

**Arxitektura:** PeerJS 1.5.5 (WebRTC data channel) `vendor/peerjs/` da lokal turadi va faqat Online tanlanganda yuklanadi. `js/net/protocol.js` — toza funksiyalar: xona kodi va havola, xabarlarni yaratish/tekshirish, qo'l skeletini siqish, yurishlar ro'yxatini qayta o'ynash. `js/net/online.js` — PeerJS ustida xona ochish/qo'shilish, salomlashish, ping, uzilishda qayta ulanish (o'yin qoidalarini bilmaydi). `main.js` ga ulanish kodi: online holati, taklif paneli, kelgan yurish/qo'lni qo'llash, o'z yurish/qo'limizni yuborish. Ichkarida online — bitta qo'l bilan kuzatiladigan rejim (`state.mode = 1`, `state.opponent = "online"`), bosh sahifada esa "Ikki kishi" ostida ko'rinadi.

**Texnologiyalar:** Sof JavaScript (ES modullar, build yo'q), PeerJS 1.5.5 (MIT), WebRTC, Canvas 2D, `node:test`.

**Spec:** [docs/superpowers/specs/2026-12-02-online-play-design.md](../specs/2026-12-02-online-play-design.md)

**Umumiy qoidalar:**
- Testlar: `node --test tests/` (loyiha papkasida). Har topshiriq oxirida hamma testlar o'tishi shart. Hozir 81 ta test bor; reja oxirida 123 ta bo'ladi.
- Kod izohlari va foydalanuvchiga ko'rinadigan matnlar o'zbekcha, apostrof matnlarda — `‘` (U+2018), mavjud kod uslubida.
- Commit faqat lokal, `feature/online-play` branchida. **Push qilinmaydi** (foydalanuvchi alohida ruxsat beradi).
- Har commit oxirida: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- Asosiy oqim (MediaPipe) bilan bir xil threadda ishlaymiz: chizish faqat o'zgarganda, qo'l xabari ≤ 15 marta/s.

**Rejadagi kod oldindan tekshirilgan:** `protocol.js`, `online.js`, `main.js` o'zgarishlari va barcha testlar rejani yozishdan oldin loyiha nusxasida ishga tushirilgan — 123/123 test o'tgan. Kodni aynan shu ko'rinishda ko'chiring.

---

## Spec'dan farqlar (va sabablari)

| Spec | Reja | Sabab |
|---|---|---|
| "TURN yo'q, ~10–15% tarmoqda ulanmaydi" | PeerJS 1.5.5 standart sozlamasida ommaviy TURN bor (`eu-0/us-0.turn.peerjs.com`) | Kutubxona kodida tekshirildi; qattiq tarmoqlarda ham ulanish ehtimoli yuqoriroq. README'da halol yoziladi |
| `hello`: `app`, `v` | `hello`: `app`, `v`, `token` | Qayta ulangan mehmonni uchinchi odamdan ajratish uchun (token bir xil — o'sha mehmon) |
| `start`: `hostColor`, `moves` | + `game` (o'yin raqami), `resigned` | Qayta o'ynashda eski o'yin xabarlarini ajratish; uzilish paytidagi taslim bo'lish yo'qolmasligi uchun |
| `hand`: `x`, `y`, `lm` | + `g` (do'st ushlab turgan dona katagi) | Do'st donani ko'targanda u uning qo'lida ko'rinadi |
| `rematch`: `accept?` | `rematch` (maydonsiz) | Ikkala tomon `rematch` yuborsa — rozi; alohida "qabul" kerak emas |
| `sync` faqat taklif qiluvchidan | `sync` ikki tomonlama: mehmonning `sync`i — so'rov, taklif qiluvchiniki — haqiqiy ro'yxat | Noto'g'ri yurish kelsa mehmon ham sinxronlash so'ray olishi kerak |
| Qayta ulanganda `sync` | Qayta ulanganda `start` (o'sha `game` bilan) | Sahifa yangilangan mehmon ranglarni ham bilishi kerak; `start` hammasini beradi |
| — | Yangi tur: `full` | "Bu o'yin allaqachon boshlangan" xabarini uchinchi odamga yetkazish |
| "Aloqa uzildi": "Qayta urinish" / "Bosh sahifaga" | "Qayta urinish" / "Bir kamerada o'ynash" | Ilovada kamera yoqilgandan keyin bosh sahifaga qaytish yo'li yo'q; "Bir kamerada" spec'dagi "Ulanib bo'lmadi" taklifiga mos |
| "Taslim bo'lish" | Ikki bosishda (3 s ichida "Rostdan taslim?") | Tasodifiy bosishdan himoya |
| — | Taklif qiluvchi sahifani yangilasa o'yin tugaydi | Doiradan tashqari (spec faqat mehmonning qayta ulanishini talab qiladi) |

---

## Fayllar xaritasi

| Fayl | Holat | Vazifasi |
|---|---|---|
| `vendor/peerjs/peerjs.min.js`, `LICENSE`, `README.md` | yangi | PeerJS 1.5.5 brauzer to'plami (o'zgartirilmagan), MIT litsenziyasi, versiya/manba/sha256 |
| `js/net/protocol.js` | yangi | Xona kodi, taklif havolasi, xabarlar (yaratish, tekshirish), qo'l skeletini siqish/ochish, yurishlarni qayta o'ynash, kelgan yurishni tekshirish, qayta ulanishda solishtirish |
| `js/net/online.js` | yangi | PeerJS'ni yuklash, xona ochish/qo'shilish, salomlashish, "band", versiya, ping, uzilish → qayta ulanish → "Aloqa uzildi" |
| `js/handShadow.js` | o'zgaradi | `HAND_STYLES.friend` — do'st qo'li rangi |
| `js/main.js` | o'zgaradi | Online holati, taklif paneli, yurish/qo'l almashish, taslim bo'lish, qayta o'ynash, holat matnlari |
| `index.html` | o'zgaradi | "Ikki kishi" ostida "Bir kamerada / Online", taklif paneli, "Aloqa uzildi" oynasi |
| `css/style.css` | o'zgaradi | Panel, ulanish nuqtasi, "Aloqa uzildi" oynasi stillari |
| `tests/protocol.test.js`, `tests/online.test.js`, `tests/online-game.test.js`, `tests/helpers/fake-peer.js` | yangi | Yangi modullar va online o'yin oqimi testlari, soxta PeerJS tarmog'i |
| `tests/handShadow.test.js` | o'zgaradi | Do'st qo'li rangi testi |
| `README.md`, spec | o'zgaradi | Online rejim, PeerJS, maxfiylik, test soni; spec'ga farqlar |

---

### Task 1: PeerJS fayllarini loyihaga joylash

**Files:**
- Create: `vendor/peerjs/peerjs.min.js`, `vendor/peerjs/LICENSE`, `vendor/peerjs/README.md`

- [ ] **Step 1: npm registry'dan paketni yuklab, butunligini tekshirish**

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
TMP=$(mktemp -d)
curl -fsSL -o "$TMP/peerjs.tgz" https://registry.npmjs.org/peerjs/-/peerjs-1.5.5.tgz
python3 -c "import hashlib,base64,sys;print('sha512-'+base64.b64encode(hashlib.sha512(open(sys.argv[1],'rb').read()).digest()).decode())" "$TMP/peerjs.tgz"
```

Kutiladi (npm registry'dagi `dist.integrity` bilan bir xil):
`sha512-viMUCPDL6CSfOu0ZqVcFqbWRXNHIbv2lPqNbrBIjbFYrflebOjItJ4hPfhjnuUCstqciHVu9vVJ7jFqqKi/EuQ==`

Mos kelmasa — **to'xtang** va foydalanuvchiga ayting.

- [ ] **Step 2: Faylni chiqarib, sha256 tekshirish**

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
mkdir -p vendor/peerjs
tar -xzf "$TMP/peerjs.tgz" -C "$TMP" package/dist/peerjs.min.js package/LICENSE
cp "$TMP/package/dist/peerjs.min.js" vendor/peerjs/peerjs.min.js
cp "$TMP/package/LICENSE" vendor/peerjs/LICENSE
shasum -a 256 vendor/peerjs/peerjs.min.js vendor/peerjs/LICENSE
tail -c 120 vendor/peerjs/peerjs.min.js
```

Kutiladi:
```
7604d8c31bec4f134b0d15c2d80b1d095ea18af005354f439f14291fcd7b4168  vendor/peerjs/peerjs.min.js
9407807dba7f47a79bfb3ac55759d63d77c9371ebd0616d5a093e97d3e810397  vendor/peerjs/LICENSE
```
Oxirgi satrlarda `window.peerjs={Peer:eG,util:ef},window.Peer=eG` ko'rinadi — kutubxona global `Peer` beradi. Hajmi 86948 bayt.

- [ ] **Step 3: `vendor/peerjs/README.md` yozish**

```markdown
# PeerJS 1.5.5

Online o'yin uchun WebRTC data channel kutubxonasi — https://peerjs.com, https://github.com/peers/peerjs

- Litsenziya: MIT (`LICENSE` — paketdagi asl matn)
- Fayl: `peerjs.min.js` — npm paketidagi `dist/peerjs.min.js`, **o'zgartirilmagan**
- Manba: https://registry.npmjs.org/peerjs/-/peerjs-1.5.5.tgz
  (paket `integrity`: `sha512-viMUCPDL6CSfOu0ZqVcFqbWRXNHIbv2lPqNbrBIjbFYrflebOjItJ4hPfhjnuUCstqciHVu9vVJ7jFqqKi/EuQ==`)

| Fayl | sha256 |
|---|---|
| `peerjs.min.js` | `7604d8c31bec4f134b0d15c2d80b1d095ea18af005354f439f14291fcd7b4168` |
| `LICENSE` | `9407807dba7f47a79bfb3ac55759d63d77c9371ebd0616d5a093e97d3e810397` |

Fayl oxiridagi `sourceMappingURL=peerjs.min.js.map` xaritasi joylanmagan — faqat brauzer
dasturchi panelida 404 ko'rinadi, ishga ta'sir qilmaydi.

Yangilash: yangi versiya tarballini yuklang, `integrity` ni npm registry bilan solishtiring,
`dist/peerjs.min.js` va `LICENSE` ni ko'chiring, shu jadvaldagi sha256 larni yangilang.
```

- [ ] **Step 4: Commit**

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
rm -rf "$TMP"
git add vendor/peerjs
git commit -m "Vendor PeerJS 1.5.5 for online play

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: `js/net/protocol.js` — kod, havola, xabarlar, qo'l, pozitsiya

**Files:**
- Create: `js/net/protocol.js`
- Test: `tests/protocol.test.js`

Muhim tafsilotlar:
- Xona kodi alifbosi `ABCDEFGHJKMNPQRSTUVWXYZ23456789` — I, L, O, 0, 1 yo'q (adashmaslik uchun). PeerJS id: `cvchess-` + kod.
- `decode()` har bir xabarni ishonchsiz deb tekshiradi va **toza nusxa** qaytaradi (ortiqcha maydonlar tashlanadi). 8192 belgidan uzun, buzuq JSON, `v ≠ 1`, noma'lum `t` yoki noto'g'ri maydonlar — rad etiladi. `MAX_PLIES = 600` — eng uzun `start` ham 8 KB ga sig'adi.
- Qo'l: 21 nuqta chimchish markaziga nisbatan, kaft uzunligi birligida, o'yinchining o'z ekranidagidek (ko'zgulangan) yoziladi va `[-4, 4]` → 0..255 ga siqiladi. Ochilgan nuqtalar `handShadow.poseToBoard(pts, cx, cy, cell, true)` ga to'g'ridan-to'g'ri beriladi (do'st qarshi tomonda — 180°).
- Kursor `x, y` oq tomondan (ichki taxta koordinatasi) yuboriladi: `orientPoint` o'z-o'ziga teskari, qora tomonda `1 - x, 1 - y`.
- `checkIncomingMove(pos, msg, myColor)`: takroriy yurish → `duplicate`; mening navbatim, `ply` mos emas yoki noqonuniy → `sync`; aks holda `apply` va `move` (`uciToMove` natijasi).
- `reconcile(local, remote, myColor)`: bizdagi ro'yxat do'stnikidan aynan bitta **o'z** yurishimiz bilan uzun bo'lsa — o'sha yurish yetib bormagan, `resend`.

- [ ] **Step 1: Testlarni yozish — `tests/protocol.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ROOM_ALPHABET, MAX_MESSAGE_CHARS, MAX_PLIES,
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
  bad(JSON.stringify({ v: 2, t: "hello", app: "cvchess", token: "abcdefgh" }), "version");
  bad(JSON.stringify({ v: 1, t: "chat", text: "salom" }), "type");
  bad(JSON.stringify({ v: 1, t: "__proto__" }), "type");
  bad(JSON.stringify({ v: 1, t: "hello", app: "other", token: "abcdefgh" }), "shape");
  bad(JSON.stringify({ v: 1, t: "hello", app: "cvchess", token: "A!" }), "shape");
  bad(JSON.stringify({ v: 1, t: "start", hostColor: "x", game: 1, moves: [] }), "shape");
  bad(JSON.stringify({ v: 1, t: "start", hostColor: "w", game: 0, moves: [] }), "shape");
  bad(JSON.stringify({ v: 1, t: "start", hostColor: "w", game: 1, moves: ["e2e9"] }), "shape");
  bad(JSON.stringify({ v: 1, t: "start", hostColor: "w", game: 1, moves: Array(MAX_PLIES + 1).fill("e2e4") }), "shape");
  bad(JSON.stringify({ v: 1, t: "move", uci: "e2e4", ply: 0 }), "shape");
  bad(JSON.stringify({ v: 1, t: "move", uci: "e2e4", ply: 1.5 }), "shape");
  bad(JSON.stringify({ v: 1, t: "move", uci: "E2E4", ply: 1 }), "shape");
  bad(JSON.stringify({ v: 1, t: "hand", x: 1.2, y: 0.5, lm: null, g: null }), "shape");
  bad(JSON.stringify({ v: 1, t: "hand", x: 0.5, y: 0.5, lm: [1, 2, 3], g: null }), "shape");
  bad(JSON.stringify({ v: 1, t: "hand", x: 0.5, y: 0.5, lm: Array(42).fill(256), g: null }), "shape");
  bad(JSON.stringify({ v: 1, t: "hand", x: 0.5, y: 0.5, lm: null, g: "z9" }), "shape");
  bad(JSON.stringify({ v: 1, t: "sync", moves: "e2e4" }), "shape");
  bad(JSON.stringify({ v: 1, t: "ping", ts: "now" }), "shape");
});

test("ortiqcha maydonlar tashlanadi", () => {
  const r = decode(JSON.stringify({ v: 1, t: "move", uci: "e2e4", ply: 1, evil: "<script>" }));
  assert.deepEqual(r, { ok: true, msg: { v: 1, t: "move", uci: "e2e4", ply: 1 } });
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
```

- [ ] **Step 2: Testlar yiqilishini ko'rish**

Run: `node --test tests/protocol.test.js`
Kutiladi: FAIL — `Cannot find module '.../js/net/protocol.js'`.

- [ ] **Step 3: `js/net/protocol.js` ni yozish**

```js
// Online o'yin protokoli: xona kodi va havola, xabarlarni yaratish va tekshirish, qo'l skeletini siqish,
// yurishlar ro'yxatini qayta o'ynash. Brauzerga bog'liq emas — tests/protocol.test.js.
import {
  createInitialBoard, createInitialCastling, applyMoveOnBoard, nextCastlingRights, nextEnPassant, oppositeColor
} from "../engine.js";
import { uciToMove } from "../ai/uci.js";
import { CAMERA_ASPECT } from "../tracking.js";

export const PROTOCOL_VERSION = 1;
export const MAX_MESSAGE_CHARS = 8192;
export const MAX_PLIES = 600;
export const PEER_PREFIX = "cvchess-";
// Chalkash belgilarsiz: I, L, O, 0, 1 yo'q.
export const ROOM_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 6;
// Qo'l nuqtalari kaft uzunligi birligida [-HAND_RANGE, HAND_RANGE] oralig'ida 0..255 ga siqiladi.
export const HAND_RANGE = 4;

const UCI_RE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const SQUARE_RE = /^[a-h][1-8]$/;
const TOKEN_RE = /^[a-z0-9]{8,32}$/;
const COLORS = ["w", "b"];

function cryptoRandom() {
  const c = globalThis.crypto;
  if (c && c.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  return Math.random();
}

export function makeRoomCode(random = cryptoRandom) {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    code += ROOM_ALPHABET[Math.floor(random() * ROOM_ALPHABET.length)];
  }
  return code;
}

// Qayta ulanishda o'sha mehmonni tanish uchun tasodifiy belgi.
export function makeToken(random = cryptoRandom) {
  const abc = "abcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 16; i += 1) token += abc[Math.floor(random() * abc.length)];
  return token;
}

// Foydalanuvchi kiritgan kod: kichik harf, bo'sh joy va chiziqcha kechiriladi. Yaroqsiz bo'lsa — null.
export function normalizeRoomCode(text) {
  const code = String(text == null ? "" : text).toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== ROOM_CODE_LENGTH) return null;
  return [...code].every((ch) => ROOM_ALPHABET.includes(ch)) ? code : null;
}

export function peerIdFor(code) {
  return PEER_PREFIX + code;
}

export function inviteUrl(href, code) {
  const url = new URL(href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("join", code);
  return url.toString();
}

export function readJoinCode(search) {
  return normalizeRoomCode(new URLSearchParams(search || "").get("join"));
}

// ---------- Xabarlar ----------
const base = (t) => ({ v: PROTOCOL_VERSION, t });

export const msg = {
  hello: (token) => ({ ...base("hello"), app: "cvchess", token }),
  start: (hostColor, game, moves, resigned = null) => ({ ...base("start"), hostColor, game, moves: moves.slice(), resigned }),
  move: (uci, ply) => ({ ...base("move"), uci, ply }),
  hand: (x, y, lm, g) => ({ ...base("hand"), x, y, lm, g }),
  noHand: () => ({ ...base("hand"), x: null, y: null, lm: null, g: null }),
  resign: () => base("resign"),
  rematch: () => base("rematch"),
  sync: (moves) => ({ ...base("sync"), moves: moves ? moves.slice() : null }),
  full: () => base("full"),
  ping: (ts) => ({ ...base("ping"), ts }),
  pong: (ts) => ({ ...base("pong"), ts })
};

export function encode(message) {
  return JSON.stringify(message);
}

const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const isUnit = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1;
const isMoveList = (a) => Array.isArray(a) && a.length <= MAX_PLIES && a.every((m) => typeof m === "string" && UCI_RE.test(m));
const isPackedHand = (a) => Array.isArray(a) && a.length === 42 && a.every((n) => isInt(n, 0, 255));

// Har tur uchun: maydonlarni tekshiradi va toza nusxa qaytaradi (ortiqcha maydonlar tashlanadi), yaroqsiz bo'lsa — null.
const READERS = {
  hello: (o) => (o.app === "cvchess" && typeof o.token === "string" && TOKEN_RE.test(o.token) ? msg.hello(o.token) : null),
  start: (o) => (COLORS.includes(o.hostColor) && isInt(o.game, 1, 9999) && isMoveList(o.moves)
    && (o.resigned === null || o.resigned === undefined || COLORS.includes(o.resigned))
    ? msg.start(o.hostColor, o.game, o.moves, o.resigned || null) : null),
  move: (o) => (typeof o.uci === "string" && UCI_RE.test(o.uci) && isInt(o.ply, 1, MAX_PLIES) ? msg.move(o.uci, o.ply) : null),
  hand: (o) => {
    if (o.x === null && o.y === null) return msg.noHand();
    if (!isUnit(o.x) || !isUnit(o.y)) return null;
    if (o.lm !== null && !isPackedHand(o.lm)) return null;
    if (o.g !== null && !(typeof o.g === "string" && SQUARE_RE.test(o.g))) return null;
    return msg.hand(o.x, o.y, o.lm === null ? null : o.lm.slice(), o.g);
  },
  resign: () => msg.resign(),
  rematch: () => msg.rematch(),
  sync: (o) => (o.moves === null ? msg.sync(null) : (isMoveList(o.moves) ? msg.sync(o.moves) : null)),
  full: () => msg.full(),
  ping: (o) => (typeof o.ts === "number" && Number.isFinite(o.ts) ? msg.ping(o.ts) : null),
  pong: (o) => (typeof o.ts === "number" && Number.isFinite(o.ts) ? msg.pong(o.ts) : null)
};

// Kelgan har bir xabar ishonchsiz: { ok: true, msg } yoki { ok: false, reason: "size" | "json" | "shape" | "version" | "type" }.
export function decode(raw) {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE_CHARS) return { ok: false, reason: "size" };
  let o;
  try {
    o = JSON.parse(raw);
  } catch (_) {
    return { ok: false, reason: "json" };
  }
  if (!o || typeof o !== "object" || Array.isArray(o)) return { ok: false, reason: "shape" };
  if (o.v !== PROTOCOL_VERSION) return { ok: false, reason: "version" };
  const read = Object.prototype.hasOwnProperty.call(READERS, o.t) ? READERS[o.t] : null;
  if (!read) return { ok: false, reason: "type" };
  const clean = read(o);
  return clean ? { ok: true, msg: clean } : { ok: false, reason: "shape" };
}

// ---------- Qo'l skeleti ----------
// Kamera nuqtalari (0..1, ko'zgulanmagan kadr) -> 42 ta 0..255 son. Nuqtalar chimchish markaziga nisbatan,
// kaft uzunligi birligida va o'yinchining o'z ekranidagidek (ko'zgulangan) yoziladi.
export function packHand(lm) {
  const palm = Math.hypot((lm[0].x - lm[9].x) * CAMERA_ASPECT, lm[0].y - lm[9].y);
  if (!(palm > 1e-6)) return null;
  const ox = (lm[4].x + lm[8].x) / 2;
  const oy = (lm[4].y + lm[8].y) / 2;
  const q = (r) => Math.round(((Math.max(-HAND_RANGE, Math.min(HAND_RANGE, r)) + HAND_RANGE) / (2 * HAND_RANGE)) * 255);
  const out = [];
  lm.forEach((p) => {
    out.push(q((-(p.x - ox) * CAMERA_ASPECT) / palm), q((p.y - oy) / palm));
  });
  return out;
}

// 42 son -> 21 nuqta (kaft birligida). Natija handShadow.poseToBoard ga to'g'ridan-to'g'ri beriladi.
export function unpackHand(packed) {
  const r = (n) => (n / 255) * 2 * HAND_RANGE - HAND_RANGE;
  const pts = [];
  for (let i = 0; i < 42; i += 2) pts.push({ x: r(packed[i]), y: r(packed[i + 1]) });
  return pts;
}

// Taxtadagi nuqta (0..1): ko'rsatish koordinatasi <-> oq tomondan koordinata. O'z-o'ziga teskari.
export function orientPoint(x, y, orientation) {
  return orientation === "b" ? { x: 1 - x, y: 1 - y } : { x, y };
}

// ---------- Pozitsiya ----------
export function initialPosition() {
  return { board: createInitialBoard(), turn: "w", castling: createInitialCastling(), enPassant: null, moves: [] };
}

// Pozitsiyaga bitta UCI yurishni qo'llaydi; noqonuniy bo'lsa — null.
export function applyUci(pos, uci) {
  const ctx = { castling: pos.castling, enPassant: pos.enPassant };
  const move = uciToMove(pos.board, ctx, uci, pos.turn);
  if (!move) return null;
  const piece = pos.board[move.from.row][move.from.col];
  return {
    board: applyMoveOnBoard(pos.board, move.from, move.to, move.promoType || "Q"),
    turn: oppositeColor(pos.turn),
    castling: nextCastlingRights(pos.castling, move.from, move.to, piece),
    enPassant: nextEnPassant(piece, move.from, move.to),
    moves: [...pos.moves, uci]
  };
}

export function replayMoves(moves) {
  let pos = initialPosition();
  for (const uci of moves) {
    pos = applyUci(pos, uci);
    if (!pos) return null;
  }
  return pos;
}

// ply-yurishni qaysi rang qiladi (1 — oqning birinchi yurishi).
export function moverOf(ply) {
  return ply % 2 === 1 ? "w" : "b";
}

// Do'stdan kelgan yurish: { action: "apply", move } | { action: "duplicate" } | { action: "sync" }.
// pos — joriy holat ({ board, turn, castling, enPassant, moves }), myColor — shu o'yinchining rangi.
export function checkIncomingMove(pos, message, myColor) {
  const { uci, ply } = message;
  if (ply <= pos.moves.length && pos.moves[ply - 1] === uci) return { action: "duplicate" };
  if (pos.turn === myColor || ply !== pos.moves.length + 1) return { action: "sync" };
  const move = uciToMove(pos.board, { castling: pos.castling, enPassant: pos.enPassant }, uci, pos.turn);
  return move ? { action: "apply", move } : { action: "sync" };
}

// Qayta ulanganda: o'zimizdagi ro'yxat do'stnikidan aynan bitta o'z yurishimiz bilan uzun bo'lsa,
// o'sha yurish yetib bormagan — uni qayta yuborish kerak. Aks holda do'stning ro'yxati to'g'ri.
export function reconcile(localMoves, remoteMoves, myColor) {
  const extra = localMoves.length === remoteMoves.length + 1
    && remoteMoves.every((m, i) => m === localMoves[i])
    && moverOf(localMoves.length) === myColor;
  return { resend: extra ? localMoves[localMoves.length - 1] : null };
}
```

- [ ] **Step 4: Testlar o'tishini tekshirish**

Run: `node --test tests/protocol.test.js` → `ℹ pass 16`, `ℹ fail 0`.
Run: `node --test tests/` → `ℹ pass 97`, `ℹ fail 0`.

- [ ] **Step 5: Commit**

```bash
git add js/net/protocol.js tests/protocol.test.js
git commit -m "Online protocol: room codes, invite links, validated messages, hand packing, move replay

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: `js/net/online.js` — PeerJS ulanishi

**Files:**
- Create: `js/net/online.js`, `tests/helpers/fake-peer.js`
- Test: `tests/online.test.js`

Muhim tafsilotlar:
- `createOnline({ createPeer, onEvent, timing, makeCode, token, now })`. Brauzerda `createPeer = (id) => new Peer(id, PEER_OPTIONS)`; testlarda soxta tarmoq.
- Ulanish `serialization: "raw"` bilan ochiladi: biz JSON satr yuboramiz va `decode()` o'zi tekshiradi (PeerJS'ning `json` rejimi xabarni bizdan oldin parse qilib, hajmni tekshirib bo'lmasdi).
- Hodisalar: `status` (`opening` | `waiting` | `connecting` | `connected` | `reconnecting` | `lost` | `failed` | `closed`), `room`, `ready` (`reconnect`), `message`, `error` (`not-found` | `network` | `unsupported` | `full` | `version` | `id-taken`).
- Taklif qiluvchi birinchi `hello`ning `token`ini eslab qoladi: shu token bilan qayta kelgan — o'sha mehmon (eski ulanish yopiladi), boshqa token — `full`.
- Kod band (`unavailable-id`) — yangi kod bilan 3 martagacha.
- Versiya mos emas: taklif qiluvchi xato chiqaradi, o'z `hello`sini yuborib ulanishni yopadi, xona ochiq qoladi; mehmon `failed`.
- Ping har `pingMs`; `deadMs` davomida hech narsa kelmasa ulanish o'lik → `reconnecting`. Mehmon har `retryMs` qayta ulanadi; `giveUpMs` dan keyin `lost`. `retry()` — yana `giveUpMs` urinish.
- Broker bilan aloqa uzilsa (`disconnected`) — `retryMs` dan keyin `peer.reconnect()`.

- [ ] **Step 1: Soxta tarmoq — `tests/helpers/fake-peer.js`**

```js
// PeerJS o'rniga soxta tarmoq: bir jarayon ichidagi "peer"lar bir-biriga ulanadi, xabarlar navbat bilan
// (setImmediate) yetkaziladi. Uzilish (dropAll) va jimlik (mute) ni sinash mumkin.

class Emitter {
  constructor() { this.handlers = {}; }
  on(event, cb) { (this.handlers[event] ||= []).push(cb); return this; }
  emit(event, ...args) { (this.handlers[event] || []).slice().forEach((cb) => cb(...args)); }
}

const later = (fn) => setImmediate(fn);

class FakeConnection extends Emitter {
  constructor(net, peerId) {
    super();
    this.net = net;
    this.peer = peerId;
    this.open = false;
    this.other = null;
  }
  send(data) {
    if (!this.open) return;
    if (this.net.muted) return;
    const other = this.other;
    this.net.sent.push(data);
    later(() => { if (other.open) other.emit("data", data); });
  }
  close() {
    if (!this.open && !this.other.open) return;
    const pair = [this, this.other];
    pair.forEach((c) => { c.open = false; });
    later(() => pair.forEach((c) => c.emit("close")));
  }
}

class FakePeer extends Emitter {
  constructor(net, id) {
    super();
    this.net = net;
    this.destroyed = false;
    this.disconnected = false;
    this.connections = [];
    if (id && net.peers.has(id)) {
      this.id = null;
      later(() => this.emit("error", { type: "unavailable-id" }));
      return;
    }
    this.id = id || "peer-" + (net.nextId += 1);
    net.peers.set(this.id, this);
    later(() => { if (!this.destroyed) this.emit("open", this.id); });
  }
  connect(targetId) {
    const local = new FakeConnection(this.net, targetId);
    const remote = new FakeConnection(this.net, this.id);
    local.other = remote;
    remote.other = local;
    this.connections.push(local);
    later(() => {
      const target = this.net.peers.get(targetId);
      if (!target || target.destroyed || this.net.unreachable) {
        if (!target || target.destroyed) this.emit("error", { type: "peer-unavailable" });
        return;
      }
      target.connections.push(remote);
      target.emit("connection", remote);
      local.open = true;
      remote.open = true;
      local.emit("open");
      remote.emit("open");
    });
    return local;
  }
  reconnect() { this.disconnected = false; }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.net.peers.get(this.id) === this) this.net.peers.delete(this.id);
    this.connections.forEach((c) => c.close());
    later(() => this.emit("close"));
  }
}

export function createFakeNetwork() {
  const net = {
    peers: new Map(),
    nextId: 0,
    muted: false,
    unreachable: false,
    sent: [],
    createPeer: (id) => new FakePeer(net, id),
    // Hamma ochiq ulanishlar uziladi (Wi-Fi bir lahza o'chgandek).
    dropAll() {
      net.peers.forEach((p) => p.connections.forEach((c) => c.close()));
    },
    peer(id) { return net.peers.get(id); }
  };
  return net;
}

export async function until(pred, ms = 2000) {
  const end = Date.now() + ms;
  while (!pred()) {
    if (Date.now() > end) throw new Error("kutish muddati tugadi");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}
```

- [ ] **Step 2: Testlarni yozish — `tests/online.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { createOnline } from "../js/net/online.js";
import { msg, encode } from "../js/net/protocol.js";
import { createFakeNetwork, until } from "./helpers/fake-peer.js";

const FAST = { pingMs: 10, deadMs: 60, retryMs: 10, giveUpMs: 200, openMs: 300 };

// Bitta o'yinchi: ulanish va unga kelgan hamma hodisalar.
function player(net, opts = {}) {
  const events = [];
  const online = createOnline({ createPeer: net.createPeer, onEvent: (e) => events.push(e), timing: FAST, ...opts });
  const of = (type) => events.filter((e) => e.type === type);
  return {
    online, events,
    statuses: () => of("status").map((e) => e.status),
    messages: () => of("message").map((e) => e.msg),
    readies: () => of("ready"),
    errors: () => of("error").map((e) => e.code),
    room: () => (of("room")[0] || {}).code
  };
}

async function pair(net, hostOpts = {}, guestOpts = {}) {
  const host = player(net, { makeCode: () => "K7Q2XM", ...hostOpts });
  host.online.host();
  await until(() => host.room());
  const guest = player(net, guestOpts);
  guest.online.join(host.room());
  await until(() => host.readies().length === 1 && guest.readies().length === 1);
  return { host, guest };
}

test("xona ochiladi, mehmon qo'shiladi, ikkalasi salomlashadi", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  assert.equal(host.room(), "K7Q2XM");
  assert.ok(net.peer("cvchess-K7Q2XM"));
  assert.deepEqual(host.statuses(), ["opening", "waiting", "connected"]);
  assert.deepEqual(guest.statuses(), ["connecting", "connected"]);
  assert.deepEqual(host.readies()[0], { type: "ready", reconnect: false });
  assert.equal(host.online.role, "host");
  assert.equal(guest.online.role, "guest");
  host.online.close();
  guest.online.close();
});

test("o'yin xabarlari ikki tomonga boradi, ping/pong o'yinga chiqmaydi", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  assert.equal(host.online.send(msg.start("w", 1, [], null)), true);
  assert.equal(guest.online.send(msg.move("e2e4", 1)), true);
  await until(() => guest.messages().length === 1 && host.messages().length === 1);
  await new Promise((r) => setTimeout(r, 40));    // bir necha ping o'tadi
  assert.deepEqual(guest.messages(), [msg.start("w", 1, [], null)]);
  assert.deepEqual(host.messages(), [msg.move("e2e4", 1)]);
  assert.ok(net.sent.some((raw) => JSON.parse(raw).t === "ping"));
  host.online.close();
  guest.online.close();
});

test("buzuq va noma'lum xabarlar tashlanadi", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  const hostSide = net.peer("cvchess-K7Q2XM").connections.find((c) => c.open);
  hostSide.send("{bad json");
  hostSide.send(JSON.stringify({ v: 1, t: "chat", text: "salom" }));
  hostSide.send(encode(msg.resign()));
  await until(() => guest.messages().length === 1);
  assert.deepEqual(guest.messages(), [msg.resign()]);
  host.online.close();
  guest.online.close();
});

test("uchinchi odam: 'bu o'yin allaqachon boshlangan'", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  const third = player(net);
  third.online.join("K7Q2XM");
  await until(() => third.errors().length === 1);
  assert.deepEqual(third.errors(), ["full"]);
  assert.equal(third.online.status, "failed");
  assert.equal(host.online.status, "connected");
  assert.equal(host.readies().length, 1);
  host.online.close();
  guest.online.close();
});

test("noto'g'ri kod: 'topilmadi'", async () => {
  const net = createFakeNetwork();
  const guest = player(net);
  guest.online.join("ZZZZZZ");
  await until(() => guest.errors().length === 1);
  assert.deepEqual(guest.errors(), ["not-found"]);
  assert.equal(guest.online.status, "failed");
});

test("kod band bo'lsa yangi kod bilan qayta uriniladi", async () => {
  const net = createFakeNetwork();
  net.createPeer("cvchess-AAAAAA");
  const codes = ["AAAAAA", "BBBBBB"];
  const host = player(net, { makeCode: () => codes.shift() });
  host.online.host();
  await until(() => host.room());
  assert.equal(host.room(), "BBBBBB");
  assert.equal(host.online.code, "BBBBBB");
  host.online.close();
});

test("versiya mos emas: mehmon xato oladi, xona ochiq qoladi", async () => {
  const net = createFakeNetwork();
  const host = player(net, { makeCode: () => "K7Q2XM" });
  host.online.host();
  await until(() => host.room());
  const raw = net.createPeer();
  await until(() => raw.id);
  const c = raw.connect("cvchess-K7Q2XM");
  const got = [];
  c.on("data", (d) => got.push(JSON.parse(d)));
  c.on("open", () => c.send(JSON.stringify({ v: 2, t: "hello", app: "cvchess", token: "abcdefgh12345678" })));
  await until(() => host.errors().length === 1 && got.length === 1);
  assert.deepEqual(host.errors(), ["version"]);
  assert.equal(got[0].t, "hello", "eski mehmon ham versiyani ko'rib xato chiqaradi");
  assert.equal(host.online.status, "waiting");
  host.online.close();
});

test("uzilish: ikkalasi 'qayta ulanmoqda', mehmon o'zi qayta ulanadi", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  net.dropAll();
  await until(() => host.readies().length === 2 && guest.readies().length === 2);
  assert.ok(host.statuses().includes("reconnecting"));
  assert.ok(guest.statuses().includes("reconnecting"));
  assert.deepEqual(host.readies()[1], { type: "ready", reconnect: true });
  assert.equal(host.online.status, "connected");
  guest.online.send(msg.resign());
  await until(() => host.messages().length === 1);
  host.online.close();
  guest.online.close();
});

test("jimlik: ping javobsiz qolsa ulanish o'lik deb topiladi va tiklanadi", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  net.muted = true;
  await until(() => guest.statuses().includes("reconnecting") && host.statuses().includes("reconnecting"));
  net.muted = false;
  await until(() => host.online.status === "connected" && guest.online.status === "connected");
  assert.equal(guest.readies().at(-1).reconnect, true);
  host.online.close();
  guest.online.close();
});

test("taklif qiluvchi qaytmasa: 'aloqa uzildi', keyin qayta urinish", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  host.online.close();
  await until(() => guest.online.status === "lost", 1000);
  assert.equal(guest.errors().length, 0);
  guest.online.retry();
  assert.equal(guest.online.status, "reconnecting");
  guest.online.close();
  assert.equal(guest.online.status, "closed");
});

test("yopilgandan keyin hech narsa yuborilmaydi", async () => {
  const net = createFakeNetwork();
  const { host, guest } = await pair(net);
  guest.online.close();
  assert.equal(guest.online.send(msg.resign()), false);
  await until(() => host.online.status === "reconnecting");
  host.online.close();
});
```

- [ ] **Step 3: Testlar yiqilishini ko'rish**

Run: `node --test tests/online.test.js`
Kutiladi: FAIL — `Cannot find module '.../js/net/online.js'`.

- [ ] **Step 4: `js/net/online.js` ni yozish**

```js
// Online ulanish: PeerJS (WebRTC data channel) ustida xona ochish/qo'shilish, salomlashish, ping,
// uzilishda qayta ulanish. O'yin qoidalarini bilmaydi — o'yin xabarlarini main.js ga uzatadi.
// PeerJS createPeer orqali beriladi, shuning uchun testlarda soxta tarmoq ishlatiladi (tests/online.test.js).
import { decode, encode, msg, makeRoomCode, makeToken, peerIdFor } from "./protocol.js";

export const PEER_LIB_URL = "vendor/peerjs/peerjs.min.js";
export const PEER_OPTIONS = { debug: 0 };
const CONNECT_OPTIONS = { reliable: true, serialization: "raw" };
const ID_ATTEMPTS = 3;

// pingMs — "tirikmisan" xabari oralig'i; deadMs — shuncha vaqt hech narsa kelmasa ulanish o'lik;
// retryMs — qayta ulanish urinishlari oralig'i; giveUpMs — shundan keyin "Aloqa uzildi";
// openMs — birinchi ulanish shu vaqtda bo'lmasa — xato.
export const NET_TIMING = { pingMs: 5000, deadMs: 15000, retryMs: 3000, giveUpMs: 30000, openMs: 20000 };

let libPromise = null;

// PeerJS faqat online tanlanganda yuklanadi (bosh sahifani sekinlashtirmaydi).
export function loadPeerLibrary(src = PEER_LIB_URL) {
  if (globalThis.Peer) return Promise.resolve(globalThis.Peer);
  if (!libPromise) {
    libPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => (globalThis.Peer ? resolve(globalThis.Peer) : reject(new Error("PeerJS topilmadi")));
      script.onerror = () => {
        libPromise = null;
        reject(new Error("PeerJS yuklanmadi"));
      };
      document.head.appendChild(script);
    });
  }
  return libPromise;
}

// onEvent ga keladigan hodisalar:
//   { type: "status", status }  — "opening" | "waiting" | "connecting" | "connected" | "reconnecting" | "lost" | "failed" | "closed"
//   { type: "room", code }      — xona ochildi (faqat taklif qiluvchida)
//   { type: "ready", reconnect } — salomlashish tugadi, o'yin xabarlarini yuborish mumkin
//   { type: "message", msg }    — o'yin xabari (start, move, hand, resign, rematch, sync)
//   { type: "error", code }     — "not-found" | "network" | "unsupported" | "full" | "version" | "id-taken"
export function createOnline({
  createPeer,
  onEvent = () => {},
  timing = {},
  makeCode = makeRoomCode,
  token = makeToken(),
  now = () => Date.now()
}) {
  const T = { ...NET_TIMING, ...timing };
  let peer = null;
  let conn = null;          // salomlashgan, ishlayotgan ulanish
  let pending = null;       // mehmon: ochilayotgan ulanish
  let role = null;
  let code = null;
  let status = "idle";
  let closed = false;
  let everReady = false;
  let guestToken = null;    // taklif qiluvchi: o'yindagi mehmonning belgisi
  let idAttempts = 0;
  let lastHeard = 0;
  let pingTimer = null;
  let retryTimer = null;
  let giveUpTimer = null;
  let openTimer = null;

  const emit = (ev) => onEvent(ev);
  function setStatus(next) {
    if (status === next) return;
    status = next;
    emit({ type: "status", status });
  }

  function clearTimers() {
    clearInterval(pingTimer);
    clearInterval(retryTimer);
    clearTimeout(giveUpTimer);
    clearTimeout(openTimer);
    pingTimer = retryTimer = giveUpTimer = openTimer = null;
  }

  function teardown() {
    clearTimers();
    const p = peer;
    peer = null;
    conn = null;
    pending = null;
    if (p && !p.destroyed) p.destroy();
  }

  function fail(errorCode) {
    if (closed) return;
    emit({ type: "error", code: errorCode });
    teardown();
    setStatus("failed");
  }

  function watchPeer(p) {
    p.on("disconnected", () => {
      // Broker bilan aloqa uzildi (o'yin ulanishi ishlashi mumkin): biroz kutib qayta ulanamiz.
      setTimeout(() => {
        if (peer === p && !p.destroyed && p.disconnected) p.reconnect();
      }, T.retryMs);
    });
    p.on("error", (err) => onPeerError(p, err && err.type));
  }

  function onPeerError(p, type) {
    if (peer !== p || closed) return;
    if (type === "unavailable-id" && role === "host" && !everReady) {
      if (idAttempts < ID_ATTEMPTS) openHost();
      else fail("id-taken");
    } else if (type === "browser-incompatible") {
      fail("unsupported");
    } else if (type === "peer-unavailable") {
      if (!everReady) fail("not-found");
    } else if (["network", "server-error", "socket-error", "socket-closed", "ssl-unavailable"].includes(type)) {
      if (!everReady) fail("network");
    }
  }

  function wireConnection(c) {
    c.on("data", (raw) => onData(c, raw));
    c.on("close", () => onConnClosed(c));
    c.on("error", () => {});
  }

  function sendOn(c, message) {
    if (c && c.open) c.send(encode(message));
  }

  // ---------- Taklif qiluvchi ----------
  function openHost() {
    idAttempts += 1;
    if (peer) {
      const old = peer;
      peer = null;
      old.destroy();
    }
    code = makeCode();
    setStatus("opening");
    const p = createPeer(peerIdFor(code));
    peer = p;
    watchPeer(p);
    p.on("open", () => {
      if (peer !== p) return;
      emit({ type: "room", code });
      if (!everReady) setStatus("waiting");
    });
    p.on("connection", (c) => {
      if (peer !== p) return;
      wireConnection(c);
    });
  }

  function hostHello(c, hello) {
    if (guestToken && hello.token !== guestToken) {
      // O'yinda boshqa mehmon bor: uchinchi odamga "band" deymiz.
      sendOn(c, msg.full());
      setTimeout(() => c.close(), 300);
      return;
    }
    guestToken = hello.token;
    const old = conn;
    conn = c;
    if (old && old !== c) old.close();
    sendOn(c, msg.hello(token));
    markReady();
  }

  // ---------- Mehmon ----------
  function dial() {
    if (!peer || peer.destroyed || peer.disconnected) return;
    if (pending && pending !== conn) pending.close();
    const c = peer.connect(peerIdFor(code), CONNECT_OPTIONS);
    pending = c;
    wireConnection(c);
    c.on("open", () => {
      if (pending === c) sendOn(c, msg.hello(token));
    });
  }

  // ---------- Umumiy ----------
  function markReady() {
    const reconnect = everReady;
    everReady = true;
    clearTimers();
    lastHeard = now();
    pingTimer = setInterval(pingTick, T.pingMs);
    setStatus("connected");
    emit({ type: "ready", reconnect });
  }

  function pingTick() {
    if (!conn) return;
    if (now() - lastHeard > T.deadMs) {
      const dead = conn;
      conn = null;
      dead.close();
      beginReconnect();
      return;
    }
    sendOn(conn, msg.ping(now()));
  }

  function onData(c, raw) {
    if (closed) return;
    const r = decode(raw);
    if (!r.ok) {
      if (r.reason === "version") onVersionMismatch(c);
      return;
    }
    const m = r.msg;
    if (c !== conn) {
      // Hali salomlashmagan ulanish: faqat hello (yoki mehmonga "band") qabul qilinadi.
      if (m.t === "hello") {
        if (role === "host") hostHello(c, m);
        else if (c === pending) {
          conn = c;
          markReady();
        }
      } else if (m.t === "full" && role === "guest" && c === pending) {
        fail("full");
      }
      return;
    }
    lastHeard = now();
    if (m.t === "ping") sendOn(c, msg.pong(m.ts));
    else if (m.t !== "pong" && m.t !== "hello" && m.t !== "full") emit({ type: "message", msg: m });
  }

  function onVersionMismatch(c) {
    if (role === "host") {
      // Mehmon ham bilsin: o'z salomimizni yuborib, ulanishni yopamiz. Xona ochiq qoladi.
      emit({ type: "error", code: "version" });
      sendOn(c, msg.hello(token));
      setTimeout(() => c.close(), 300);
    } else {
      fail("version");
    }
  }

  function onConnClosed(c) {
    if (c === pending && c !== conn) pending = null;
    if (c !== conn || closed) return;
    conn = null;
    beginReconnect();
  }

  function beginReconnect() {
    clearTimers();
    setStatus("reconnecting");
    giveUpTimer = setTimeout(() => {
      clearTimers();
      if (pending) pending.close();
      pending = null;
      setStatus("lost");
    }, T.giveUpMs);
    if (role === "guest") {
      retryTimer = setInterval(() => {
        if (!conn) dial();
      }, T.retryMs);
      dial();
    }
  }

  return {
    get role() { return role; },
    get code() { return code; },
    get status() { return status; },

    host() {
      role = "host";
      idAttempts = 0;
      openHost();
    },

    join(roomCode) {
      role = "guest";
      code = roomCode;
      setStatus("connecting");
      const p = createPeer(undefined);
      peer = p;
      watchPeer(p);
      p.on("open", () => {
        if (peer === p && !conn) dial();
      });
      openTimer = setTimeout(() => {
        if (!everReady) fail("network");
      }, T.openMs);
    },

    send(message) {
      if (!conn || !conn.open) return false;
      conn.send(encode(message));
      return true;
    },

    // "Aloqa uzildi" oynasidagi "Qayta urinish".
    retry() {
      if (status === "lost" && peer) beginReconnect();
    },

    close() {
      if (closed) return;
      closed = true;
      if (conn) conn.close();
      teardown();
      setStatus("closed");
    }
  };
}
```

- [ ] **Step 5: Testlar o'tishini va barqarorligini tekshirish**

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
for i in 1 2 3 4 5; do node --test tests/online.test.js 2>&1 | grep -E "^ℹ (pass|fail)"; done
node --test tests/ 2>&1 | grep -E "^ℹ (pass|fail)"
```

Kutiladi: har safar `ℹ pass 11`, `ℹ fail 0` (vaqtga bog'liq testlar 5 marta ham o'tishi kerak); hammasi `ℹ pass 108`.

- [ ] **Step 6: Commit**

```bash
git add js/net/online.js tests/online.test.js tests/helpers/fake-peer.js
git commit -m "Online connection over PeerJS: rooms, handshake, busy room, ping, reconnect

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Do'st qo'li rangi (`handShadow.js`)

**Files:**
- Modify: `js/handShadow.js` (`HAND_STYLES`)
- Test: `tests/handShadow.test.js`

- [ ] **Step 1: Test qo'shish**

`tests/handShadow.test.js` importiga `HAND_STYLES` ni qo'shing:

```js
import {
  HAND_STYLES, cameraHandPoints, pinchPose, poseToBoard, planRobotMove, robotFrame,
  ROBOT_TIMING, ROBOT_TOTAL_MS, ROBOT_PHASES
} from "../js/handShadow.js";
```

Fayl oxiriga:

```js
test("do'st qo'li o'z rangida chiziladi", () => {
  assert.ok(HAND_STYLES.friend);
  ["palm", "outline", "line"].forEach((k) => assert.equal(typeof HAND_STYLES.friend[k], "string"));
  assert.notDeepEqual(HAND_STYLES.friend, HAND_STYLES.w);
  assert.notDeepEqual(HAND_STYLES.friend, HAND_STYLES.robot);
});
```

- [ ] **Step 2: Yiqilishini ko'rish**

Run: `node --test tests/handShadow.test.js` → FAIL (`HAND_STYLES.friend` yo'q).

- [ ] **Step 3: Rangni qo'shish**

`js/handShadow.js` da `HAND_STYLES` ichida `robot` qatoridan keyin (vergulni unutmang):

```js
  robot: { palm: "rgba(120, 150, 180, 0.32)", outline: "rgba(20, 35, 55, 0.45)", line: "rgba(205, 222, 240, 0.9)" },
  friend: { palm: "rgba(217, 154, 62, 0.3)", outline: "rgba(60, 30, 10, 0.4)", line: "rgba(245, 210, 150, 0.9)" }
```

- [ ] **Step 4: Testlar**

Run: `node --test tests/` → `ℹ pass 109`, `ℹ fail 0`.

- [ ] **Step 5: Commit**

```bash
git add js/handShadow.js tests/handShadow.test.js
git commit -m "Hand shadow colour for the online friend

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Bosh sahifa va o'yin ekrani belgilari (HTML, CSS)

**Files:**
- Modify: `index.html`, `css/style.css`

Bu topshiriqdan keyin sahifa ochiladi, lekin yangi tugmalar hali ishlamaydi (Task 6 ulaydi). `main.js` hali yangi elementlarga murojaat qilmaydi, shuning uchun testlar o'zgarmaydi.

- [ ] **Step 1: `index.html` — `<body>` boshlang'ich `data-play`**

Topish: `<body data-mode="1">` → Almashtirish: `<body data-mode="1" data-play="self">`

- [ ] **Step 2: `index.html` — "Ikki kishi" kartasi tavsifi**

Topish:
```html
          <span class="mode-desc">Oq — o‘ng qo‘l, qora — chap qo‘l</span>
```
Almashtirish:
```html
          <span class="mode-desc">Bir kamerada yoki online — do‘st bilan</span>
```

- [ ] **Step 3: `index.html` — "Ikki kishi" tanlovlari va taklif paneli**

`#soloOptions` bloki yopilgandan keyin, `<p class="trust">` dan oldin qo'ying. Topish:
```html
        </div>
      </div>
      <p class="trust">
```
Almashtirish:
```html
        </div>
      </div>
      <div id="twoOptions" class="solo-options two-options">
        <div class="opt-row" role="radiogroup" aria-label="Qayerda o‘ynaysiz">
          <span class="opt-label">Qayerda</span>
          <button type="button" class="opt" data-play="two" role="radio" aria-checked="true">Bir kamerada</button>
          <button type="button" class="opt" data-play="online" role="radio" aria-checked="false">Online</button>
        </div>
        <div class="online-only lobby">
          <p id="inviteCard" class="invite-card" hidden>Sizni o‘yinga taklif qilishdi (<strong id="inviteCode"></strong>)</p>
          <div class="opt-row" role="radiogroup" aria-label="Rangingiz (online)">
            <span class="opt-label">Rangingiz</span>
            <button type="button" class="opt" data-color="w" role="radio" aria-checked="true">Oq</button>
            <button type="button" class="opt" data-color="b" role="radio" aria-checked="false">Qora</button>
            <button type="button" class="opt" data-color="random" role="radio" aria-checked="false">Tasodifiy</button>
          </div>
          <button id="inviteBtn" class="lobby-btn" type="button">Do‘stni taklif qilish</button>
          <div id="roomBox" class="room-box" hidden>
            <p class="room-title">Xona kodi: <strong id="roomCode" class="room-code"></strong></p>
            <input id="roomLink" class="room-link" type="text" readonly aria-label="Taklif havolasi" />
            <div class="room-actions">
              <button id="copyLinkBtn" class="opt" type="button">Nusxalash</button>
              <button id="shareLinkBtn" class="opt" type="button" hidden>Ulashish</button>
              <button id="cancelRoomBtn" class="opt" type="button">Bekor qilish</button>
            </div>
          </div>
          <form id="joinForm" class="opt-row join-row">
            <label class="opt-label" for="joinInput">Kod bilan</label>
            <input id="joinInput" class="join-input" type="text" maxlength="8" autocomplete="off" spellcheck="false" placeholder="K7Q2XM" />
            <button class="opt" type="submit">Qo‘shilish</button>
          </form>
          <p id="lobbyStatus" class="lobby-status" aria-live="polite"></p>
          <p class="online-note">Do‘stingizga faqat yurishlar va qo‘l skeleti boradi — video yuborilmaydi.</p>
        </div>
      </div>
      <p class="trust">
```

Eslatma: bu yerdagi `data-color` tugmalari `#soloOptions` dagilar bilan bir xil holatda turadi (`main.js` hamma `button.opt[data-color]` ni birga belgilaydi va bog'laydi); `data-play` tugmalari yuqori paneldagi `data-play` tugmalari kabi `setPlay` ni chaqiradi.

- [ ] **Step 4: `index.html` — "Aloqa uzildi" oynasi**

Topish:
```html
            <div id="gameOverBanner" class="game-over-banner hidden" aria-live="polite"></div>
```
Almashtirish:
```html
            <div id="gameOverBanner" class="game-over-banner hidden" aria-live="polite"></div>
            <div id="netNotice" class="net-notice hidden" role="alertdialog" aria-live="assertive">
              <p id="netNoticeText">Aloqa uzildi</p>
              <div class="net-notice-actions">
                <button id="netRetryBtn" type="button">Qayta urinish</button>
                <button id="netLocalBtn" type="button">Bir kamerada o‘ynash</button>
              </div>
            </div>
```

- [ ] **Step 5: `css/style.css` — ko'rinish qoidalari**

Topish:
```css
body[data-mode="2"] .solo-options,
body:not([data-opponent="computer"]) .computer-only {
  display: none;
}
```
Almashtirish:
```css
body[data-play="two"] #soloOptions,
body[data-play="online"] #soloOptions,
body[data-play="self"] #twoOptions,
body[data-play="computer"] #twoOptions,
body:not([data-opponent="computer"]) .computer-only,
body:not([data-play="online"]) .online-only {
  display: none;
}
```

- [ ] **Step 6: `css/style.css` — panel stillari**

`.opt-level { … }` blokidan keyin qo'shing:

```css
/* Ikki kishi: "Bir kamerada" / "Online" va online taklif paneli */
.two-options [hidden] {
  display: none;
}

.lobby {
  display: grid;
  gap: 10px;
}

.invite-card {
  margin: 0;
  padding: 10px 14px;
  border-radius: 12px;
  background: #f1e4cc;
  color: #2a1810;
  font-weight: 600;
}

.lobby-btn {
  justify-self: start;
  padding: 10px 18px;
  border-radius: 10px;
  border: 2px solid #2a1810;
  background: #2a1810;
  color: #f1dfbf;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.lobby-btn:hover {
  background: #4a2c1a;
}

.room-box {
  display: grid;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 2px dashed #c9a67e;
  background: #fbf6ec;
}

.room-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #5a4632;
}

.room-code {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 24px;
  letter-spacing: 0.16em;
  color: #2a1810;
}

.room-link {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 10px;
  border: 1px solid #c9a67e;
  border-radius: 8px;
  background: #ffffff;
  color: #3d3025;
  font-size: 13px;
}

.room-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.join-input {
  width: 10ch;
  padding: 7px 10px;
  border-radius: 10px;
  border: 2px solid #c9a67e;
  background: #ffffff;
  color: #1c1712;
  font: 600 15px ui-monospace, Menlo, Consolas, monospace;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.lobby-status {
  margin: 0;
  min-height: 1.4em;
  font-size: 14px;
  color: #5a4632;
}

.online-note {
  margin: 0;
  font-size: 13px;
  color: #6b5743;
}
```

- [ ] **Step 7: `css/style.css` — ulanish nuqtasi va "Aloqa uzildi" oynasi**

`.opponent-tag[hidden] { display: none; }` blokidan keyin qo'shing:

```css
/* Online: yuqori paneldagi ulanish nuqtasi (yashil — ulangan, sariq — kutilmoqda, qizil — uzildi) */
.opponent-tag[data-net]:not([data-net=""])::before {
  content: "";
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  vertical-align: 1px;
  background: #d9a23e;
}

.opponent-tag[data-net="connected"]::before {
  background: #3f9a53;
}

.opponent-tag[data-net="lost"]::before,
.opponent-tag[data-net="failed"]::before {
  background: #c0392b;
}

/* Online: "Aloqa uzildi" oynasi taxta ustida */
.net-notice {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(88%, 430px);
  padding: 16px 18px;
  border-radius: 12px;
  border: 2px solid rgba(255, 255, 255, 0.62);
  background: rgba(24, 31, 40, 0.94);
  color: #ffffff;
  font-weight: 700;
  text-align: center;
  line-height: 1.45;
  z-index: 60;
}

.net-notice p {
  margin: 0 0 12px;
}

.net-notice-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}

.net-notice-actions button {
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  background: #f1dfbf;
  color: #2a1810;
  font-weight: 700;
  cursor: pointer;
}

.net-notice-actions button + button {
  background: transparent;
  color: #ffffff;
}
```

- [ ] **Step 8: Tekshirish va commit**

Run: `node --test tests/` → `ℹ pass 109`, `ℹ fail 0` (o'zgarmaydi).

```bash
git add index.html css/style.css
git commit -m "Start screen: one camera / online choice, invite panel; connection dot and lost-connection notice

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: `main.js` — online o'yinni ulash

**Files:**
- Modify: `js/main.js`
- Test: `tests/online-game.test.js` (yangi)

Asosiy qarorlar:
- `state.opponent` endi `"self" | "computer" | "online"`. Saqlanadigan bir kishilik tanlov — `state.soloOpponent` (localStorage'ga faqat u yoziladi, online saqlanmaydi). `state.twoChoice` — "Ikki kishi" ichidagi oxirgi tanlov (`"two" | "online"`).
- `playKey()` → `"self" | "computer" | "two" | "online"`, `document.body.dataset.play` ga yoziladi (CSS shunga qarab panellarni ko'rsatadi). Kartalar `chooseCard(n)` orqali `setPlay` ni chaqiradi.
- `isHumanTurn()` online'da: o'yin boshlangan, taslim bo'linmagan va navbat o'yinchining rangida.
- `commitMove` o'z yurishimizni `move(uci, ply)` qilib yuboradi; do'stning yurishi `checkIncomingMove` dan o'tib, xuddi shu `commitMove` bilan qo'llanadi (ovoz, shoh, mat, rux sirpanishi — hammasi bir xil).
- Taklif qiluvchi — asosiy: `ready` da `start(hostColor, game, moves, resigned)` yuboradi (birinchi marta ham, qayta ulanganda ham). Mehmon `start` dan rangini va pozitsiyani oladi; o'sha o'yin bo'lsa — `reconcile` bilan yetib bormagan yurishini qayta qiladi.
- Taslim bo'lish: `state.resignedBy` → `updateGameStateFlags` o'yinni tugatadi. Qayta o'ynash: ikkala tomon `rematch` yuborgach, taklif qiluvchi ranglarni almashtirib `start(…, game + 1, [])` yuboradi.
- Qo'l: `maybeSendHand` har kadrda chaqiriladi, lekin faqat qo'l natijasi yoki ushlangan dona o'zgarganda va 66 ms dan tez emas yuboradi. Do'st qo'li 1.5 s yangilanmasa yashiriladi. Do'st ko'targan dona `#dragPiece` da uning qo'li bilan yuradi, katagida ko'rinmaydi.
- PeerJS faqat online ulanish ochilganda `loadPeerLibrary()` bilan yuklanadi. Testlarda `setNetFactory(fakeNet)`.

- [ ] **Step 1: Testlarni yozish — `tests/online-game.test.js`**

```js
// Online o'yin oqimi: main.js soxta brauzerda, tarmoq o'rnida soxta ulanish (hodisalarni test o'zi yuboradi).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { loadGame, clock, hand, OPEN, CLOSED } from "./helpers/browser-stub.js";
import { msg } from "../js/net/protocol.js";

let G;
before(async () => { G = await loadGame(); });

const sq = (s) => ({ row: 8 - Number(s[1]), col: s.charCodeAt(0) - 97 });
const pieceAt = (s) => G.state.board[sq(s).row][sq(s).col];
const soloCam = (nx, ny) => [0.5 + (0.5 - nx) * 0.62, 0.5 + (ny - 0.5) * 0.62];
const center = (s) => { const p = sq(s); return [(p.col + 0.5) / 8, (p.row + 0.5) / 8]; };
const centerFlipped = (s) => { const p = sq(s); return [(7 - p.col + 0.5) / 8, (7 - p.row + 0.5) / 8]; };

function solo(x, y, gap) {
  clock.now += 33;
  G.onHandResults({ multiHandLandmarks: [hand(x, y, gap)], multiHandedness: [{ label: "Right", score: 0.9 }] });
  G.state.tracking = G.activeTracker();
  G.updateCursorAndHover(clock.now);
  G.updateInteractionTransitions();
  G.drawHandShadows();
}
function hold(x, y, gap, n) { for (let i = 0; i < n; i += 1) solo(x, y, gap); }
function moveBy(centerFn, from, to) {
  let [x, y] = soloCam(...centerFn(from));
  hold(x, y, OPEN, 15);
  solo(x, y, CLOSED);
  [x, y] = soloCam(...centerFn(to));
  hold(x, y, CLOSED, 15);
  hold(x, y, OPEN, 2);
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

// Soxta tarmoq: main.js nima yuborganini yozib oladi, hodisalarni test o'zi beradi.
let nets = [];
function fakeNet(onEvent) {
  const n = {
    onEvent, sent: [], role: null, code: null, closed: 0, retried: 0,
    host() { this.role = "host"; },
    join(code) { this.role = "guest"; this.code = code; },
    send(m) { this.sent.push(m); return true; },
    retry() { this.retried += 1; },
    close() { this.closed += 1; },
    emit(ev) { this.onEvent(ev); },
    sentOf(t) { return this.sent.filter((m) => m.t === t); }
  };
  nets.push(n);
  return n;
}
const lastNet = () => nets[nets.length - 1];

async function hostGame(color = "w") {
  clock.now += 5000;
  nets = [];
  G.setNetFactory(fakeNet);
  G.state.phase = "game";
  G.setPlay("self");
  G.setColorChoice(color);
  G.hostRoom();
  await flush();
  const n = lastNet();
  n.emit({ type: "status", status: "waiting" });
  n.emit({ type: "room", code: "K7Q2XM" });
  n.emit({ type: "status", status: "connected" });
  n.emit({ type: "ready", reconnect: false });
  return n;
}

async function guestGame(hostColor = "w", moves = []) {
  clock.now += 5000;
  nets = [];
  G.setNetFactory(fakeNet);
  G.state.phase = "game";
  G.setPlay("self");
  G.joinRoom("k7q2xm");
  await flush();
  const n = lastNet();
  n.emit({ type: "status", status: "connected" });
  n.emit({ type: "ready", reconnect: false });
  n.emit({ type: "message", msg: msg.start(hostColor, 1, moves, null) });
  return n;
}

function leave() {
  G.setPlay("self");
  G.setColorChoice("w");
}

test("taklif qiluvchi: xona, havola va o'yin boshlanishi", async () => {
  const n = await hostGame("b");
  assert.equal(n.role, "host");
  assert.equal(G.state.opponent, "online");
  assert.equal(G.state.online.code, "K7Q2XM");
  assert.equal(G.state.online.link, "http://localhost:8000/?join=K7Q2XM");
  assert.deepEqual(n.sentOf("start"), [msg.start("b", 1, [], null)]);
  assert.equal(G.state.orientation, "b");
  assert.equal(G.state.online.started, true);
  leave();
  assert.equal(n.closed, 1);
  assert.equal(G.state.opponent, "self");
});

test("taklif qiluvchi: o'z navbatida yuradi, do'st yurishi qo'llanadi", async () => {
  const n = await hostGame("w");
  moveBy(center, "e2", "e4");
  assert.deepEqual(n.sentOf("move"), [msg.move("e2e4", 1)]);
  moveBy(center, "d2", "d4");
  assert.equal(pieceAt("d2"), "wP", "do'st navbatida yurib bo'lmaydi");
  n.emit({ type: "message", msg: msg.move("e7e5", 2) });
  assert.equal(pieceAt("e5"), "bP");
  assert.deepEqual(G.state.moves, ["e2e4", "e7e5"]);
  assert.equal(n.sentOf("move").length, 1, "do'stning yurishi qaytarib yuborilmaydi");
  leave();
});

test("noqonuniy yoki navbatsiz yurish: qo'llanmaydi, sync yuboriladi", async () => {
  const n = await hostGame("w");
  n.emit({ type: "message", msg: msg.move("e7e5", 1) });
  assert.equal(pieceAt("e7"), "bP");
  assert.deepEqual(n.sentOf("sync"), [msg.sync([])]);
  moveBy(center, "e2", "e4");
  n.emit({ type: "message", msg: msg.move("e7e4", 2) });
  assert.equal(pieceAt("e7"), "bP");
  assert.equal(n.sentOf("sync").length, 2);
  n.emit({ type: "message", msg: msg.move("e2e4", 1) });
  assert.equal(n.sentOf("sync").length, 2, "takroriy yurish jim e'tiborsiz qoldiriladi");
  leave();
});

test("mehmon: kod bilan qo'shiladi, rangi va taxtasi start'dan olinadi", async () => {
  const n = await guestGame("w", ["e2e4"]);
  assert.equal(n.role, "guest");
  assert.equal(n.code, "K7Q2XM");
  assert.equal(G.state.humanColor, "b");
  assert.equal(G.state.orientation, "b");
  assert.equal(pieceAt("e4"), "wP");
  moveBy(centerFlipped, "e7", "e5");
  assert.deepEqual(n.sentOf("move"), [msg.move("e7e5", 2)]);
  leave();
});

test("mehmon: noto'g'ri kod — xabar, ulanish ochilmaydi", async () => {
  nets = [];
  G.setNetFactory(fakeNet);
  G.joinRoom("12");
  await flush();
  assert.equal(nets.length, 0);
  assert.match(G.state.online.error, /6 ta belgi/);
  leave();
});

test("qayta ulanish: yetib bormagan o'z yurishimiz qayta yuboriladi", async () => {
  const n = await guestGame("w", ["e2e4"]);
  n.emit({ type: "status", status: "reconnecting" });
  moveBy(centerFlipped, "e7", "e5");                 // yuborildi, lekin yo'qoldi
  n.emit({ type: "status", status: "connected" });
  n.emit({ type: "ready", reconnect: true });
  n.emit({ type: "message", msg: msg.start("w", 1, ["e2e4"], null) });
  assert.deepEqual(G.state.moves, ["e2e4", "e7e5"]);
  assert.deepEqual(n.sentOf("move"), [msg.move("e7e5", 2), msg.move("e7e5", 2)]);
  leave();
});

test("mehmon sync so'raydi va taklif qiluvchining ro'yxatini oladi", async () => {
  const n = await guestGame("w", ["e2e4"]);
  n.emit({ type: "message", msg: msg.move("d2d4", 5) });
  assert.deepEqual(n.sentOf("sync"), [msg.sync(["e2e4"])]);
  n.emit({ type: "message", msg: msg.sync(["e2e4", "e7e5", "g1f3"]) });
  assert.equal(pieceAt("f3"), "wN");
  assert.equal(G.state.turn, "b");
  leave();
});

test("taslim bo'lish ikki bosishda, keyin qayta o'ynash: ranglar almashadi", async () => {
  const n = await hostGame("w");
  G.onNewGameButton();
  assert.equal(G.state.gameOver, false, "birinchi bosish faqat so'raydi");
  G.onNewGameButton();
  assert.equal(G.state.gameOver, true);
  assert.match(G.state.gameOverText, /Siz taslim/);
  assert.deepEqual(n.sentOf("resign"), [msg.resign()]);
  G.onNewGameButton();
  assert.deepEqual(n.sentOf("rematch"), [msg.rematch()]);
  assert.equal(n.sentOf("start").length, 1, "do'st hali rozi emas");
  n.emit({ type: "message", msg: msg.rematch() });
  assert.deepEqual(n.sentOf("start").at(-1), msg.start("b", 2, [], null));
  assert.equal(G.state.humanColor, "b");
  assert.equal(G.state.orientation, "b");
  assert.equal(G.state.gameOver, false);
  leave();
});

test("do'st taslim bo'ladi; mehmon qayta o'ynashga rozi bo'ladi", async () => {
  const n = await guestGame("w");
  n.emit({ type: "message", msg: msg.resign() });
  assert.equal(G.state.gameOver, true);
  assert.match(G.state.gameOverText, /Do‘stingiz taslim/);
  n.emit({ type: "message", msg: msg.rematch() });
  assert.equal(G.state.online.remoteRematch, true);
  G.onNewGameButton();
  assert.deepEqual(n.sentOf("rematch"), [msg.rematch()]);
  n.emit({ type: "message", msg: msg.start("b", 2, [], null) });
  assert.equal(G.state.humanColor, "w");
  assert.equal(G.state.orientation, "w");
  assert.equal(G.state.gameOver, false);
  assert.equal(G.state.online.localRematch, false);
  leave();
});

test("do'st qo'li: soya va ko'tarilgan dona", async () => {
  const n = await hostGame("w");
  moveBy(center, "e2", "e4");
  const lm = Array.from({ length: 42 }, () => 128);
  n.emit({ type: "message", msg: msg.hand(0.5, 0.2, lm, "g8") });
  assert.ok(G.state.friendHand.pts, "skelet ochildi");
  assert.deepEqual(G.friendCarry(), { square: sq("g8"), piece: "bN" });
  G.drawHandShadows();
  n.emit({ type: "message", msg: msg.hand(0.5, 0.2, null, "e4") });
  assert.equal(G.friendCarry(), null, "o'zimizning donani do'st ko'tara olmaydi");
  n.emit({ type: "message", msg: msg.noHand() });
  assert.equal(G.state.friendHand, null);
  leave();
});

test("o'z qo'limiz do'stga yuboriladi (o'zgarganda)", async () => {
  const n = await hostGame("w");
  G.state.cameraOn = true;              // animationLoop faqat kamera yoniq bo'lsa ishlaydi
  try {
    hold(0.5, 0.5, OPEN, 3);
    G.animationLoop(clock.now);
    const sent = n.sentOf("hand");
    assert.equal(sent.length, 1);
    assert.ok(sent[0].x >= 0 && sent[0].x <= 1 && sent[0].lm.length === 42);
    G.animationLoop(clock.now + 100);
    assert.equal(n.sentOf("hand").length, 1, "qo'l o'zgarmasa qayta yuborilmaydi");
  } finally {
    G.state.cameraOn = false;
    leave();
  }
});

test("havola orqali kelgan do'st kamerani yoqqach ulanadi", async () => {
  nets = [];
  G.setNetFactory(fakeNet);
  G.applyJoinCode("K7Q2XM");
  assert.equal(G.state.opponent, "online");
  assert.equal(G.state.online.joinCode, "K7Q2XM");
  assert.equal(nets.length, 0);
  G.startWarmup();
  await flush();
  assert.equal(lastNet().role, "guest");
  assert.equal(lastNet().code, "K7Q2XM");
  G.state.phase = "game";
  leave();
});

test("aloqa uzildi: qayta urinish online.retry() ni chaqiradi", async () => {
  const n = await guestGame("w");
  n.emit({ type: "status", status: "lost" });
  G.retryOnline();
  assert.equal(n.retried, 1);
  leave();
});

test("kartalar: 'Ikki kishi' oxirgi tanlangan variantga, 'Bir kishi' saqlangan raqibga qaytadi", async () => {
  await hostGame("w");
  G.chooseCard(1);
  assert.equal(G.state.opponent, "self");
  assert.equal(G.state.mode, 1);
  G.chooseCard(2);
  assert.equal(G.state.opponent, "online");
  G.setPlay("two");
  G.chooseCard(1);
  G.chooseCard(2);
  assert.equal(G.state.mode, 2);
  leave();
});
```

- [ ] **Step 2: Testlar yiqilishini ko'rish**

Run: `node --test tests/online-game.test.js`
Kutiladi: FAIL — `G.setNetFactory is not a function`.

- [ ] **Step 3: `main.js` ga o'zgarishlar**

Har bir "Topish" matni faylda **aynan bir marta** uchraydi. Tartib bilan bajaring.

**Importlar**

1) Topish:

```js
  nextEnPassant,
  evaluatePosition
} from "./engine.js";
```

Almashtirish:

```js
  nextEnPassant,
  evaluatePosition,
  oppositeColor
} from "./engine.js";
```

2) Topish:

```js
import { moveToUci, uciToMove, clampLevel } from "./ai/uci.js";
import { createComputer } from "./ai/computer.js";
```

Almashtirish:

```js
import { moveToUci, uciToMove, clampLevel, squareName, parseSquare } from "./ai/uci.js";
import { createComputer } from "./ai/computer.js";
import { createOnline, loadPeerLibrary, PEER_OPTIONS } from "./net/online.js";
import {
  msg as netMsg, inviteUrl, readJoinCode, normalizeRoomCode, packHand, unpackHand, orientPoint,
  replayMoves, checkIncomingMove, reconcile
} from "./net/protocol.js";
```


**Online elementlari (bosh sahifa paneli va "Aloqa uzildi" oynasi)**

3) Topish:

```js
const squareEls = [];
```

Almashtirish:

```js
// Online: bosh sahifadagi taklif paneli va o'yin ekranidagi "Aloqa uzildi" oynasi.
const lobbyEls = {
  inviteCard: document.getElementById("inviteCard"),
  inviteCode: document.getElementById("inviteCode"),
  inviteBtn: document.getElementById("inviteBtn"),
  roomBox: document.getElementById("roomBox"),
  roomCode: document.getElementById("roomCode"),
  roomLink: document.getElementById("roomLink"),
  copyBtn: document.getElementById("copyLinkBtn"),
  shareBtn: document.getElementById("shareLinkBtn"),
  cancelBtn: document.getElementById("cancelRoomBtn"),
  joinForm: document.getElementById("joinForm"),
  joinInput: document.getElementById("joinInput"),
  status: document.getElementById("lobbyStatus")
};
const netNoticeEl = document.getElementById("netNotice");
const netNoticeText = document.getElementById("netNoticeText");
const netRetryBtn = document.getElementById("netRetryBtn");
const netLocalBtn = document.getElementById("netLocalBtn");

const squareEls = [];
```


**Holat: yangi maydonlar va `freshOnline()`**

4) Topish:

```js
  // Bir kishilik rejimda raqib: "self" — o'yinchi ikkala tomon uchun, "computer" — Stockfish.
  opponent: "self",
```

Almashtirish:

```js
  // Bir kishilik rejimda raqib: "self" — o'yinchi ikkala tomon uchun, "computer" — Stockfish,
  // "online" — boshqa kompyuterdagi do'st (bitta qo'l bilan kuzatiladi, shuning uchun mode 1).
  opponent: "self",
  soloOpponent: "self",   // saqlanadigan bir kishilik tanlov ("self" | "computer")
  twoChoice: "two",       // "Ikki kishi" ichidagi tanlov: "two" (bir kamerada) | "online"
  online: freshOnline(),
  friendHand: null,       // do'st qo'li: { x, y (0..1, ko'rsatish), pts, g, at, seq }
  resignedBy: null,       // online: taslim bo'lgan rang
```

5) Topish:

```js
function trackersInUse() {
```

Almashtirish:

```js
function freshOnline() {
  return {
    role: null,          // "host" (taklif qiluvchi) | "guest"
    status: "idle",      // online.js holati
    code: "",
    link: "",
    error: "",
    notice: "",
    joinCode: "",        // havoladagi ?join= kodi
    game: 0,             // nechanchi o'yin (qayta o'ynashda oshadi)
    hostColor: "w",
    started: false,      // "start" xabari yuborilgan/olingan
    localRematch: false,
    remoteRematch: false,
    confirmResignUntil: 0
  };
}

function trackersInUse() {
```


**Sozlamalar, `isOnlineGame`, `playKey`, `seatColor`, tanlov belgilari, `setPlay`, `chooseCard`, `isHumanTurn`**

6) Topish:

```js
    if (saved.opponent === "computer" || saved.opponent === "self") state.opponent = saved.opponent;
```

Almashtirish:

```js
    if (saved.opponent === "computer" || saved.opponent === "self") state.opponent = state.soloOpponent = saved.opponent;
```

7) Topish:

```js
      opponent: state.opponent, colorChoice: state.colorChoice, level: state.level
```

Almashtirish:

```js
      opponent: state.soloOpponent, colorChoice: state.colorChoice, level: state.level
```

8) Topish:

```js
function playKey() {
  if (state.mode === 2) return "two";
  return state.opponent === "computer" ? "computer" : "self";
}
```

Almashtirish:

```js
function isOnlineGame() {
  return state.mode === 1 && state.opponent === "online";
}

function playKey() {
  if (state.mode === 2) return "two";
  if (state.opponent === "online") return "online";
  return state.opponent === "computer" ? "computer" : "self";
}

// Pastda turadigan rang: kompyuter va online o'yinda — o'yinchining rangi, aks holda oq.
function seatColor() {
  return (isComputerGame() || isOnlineGame()) ? state.humanColor : "w";
}
```

9) Topish:

```js
  document.body.dataset.opponent = state.opponent;
```

Almashtirish:

```js
  document.body.dataset.opponent = state.opponent;
  document.body.dataset.play = playKey();
```

10) Topish:

```js
  mark("button[data-mode]", (b) => Number(b.dataset.mode) === state.mode);
```

Almashtirish:

```js
  mark("button[data-mode]", (b) => Number(b.dataset.mode) === (state.mode === 2 || isOnlineGame() ? 2 : 1));
```

11) Topish:

```js
  const tag = isComputerGame() ? "Kompyuter · " + state.level + "-daraja" : "";
  setText(opponentTagEl, tag);
  opponentTagEl.hidden = !tag;
}
```

Almashtirish:

```js
  let tag = "";
  if (isComputerGame()) tag = "Kompyuter · " + state.level + "-daraja";
  else if (isOnlineGame()) tag = "Online · do‘st bilan";
  setText(opponentTagEl, tag);
  opponentTagEl.hidden = !tag;
  opponentTagEl.dataset.net = isOnlineGame() ? state.online.status : "";
  renderLobby();
}
```

12) Topish:

```js
function setOpponent(opponent) {
  state.opponent = opponent === "computer" ? "computer" : "self";
```

Almashtirish:

```js
function setOpponent(opponent) {
  state.opponent = state.soloOpponent = opponent === "computer" ? "computer" : "self";
```

13) Topish:

```js
  if (isComputerGame()) resetGame();
  else updateSelectionUi();
```

Almashtirish:

```js
  // Online'da rang faqat o'yin boshlanmaguncha (taklif qiluvchi uchun) o'zgaradi.
  if (isComputerGame() || (isOnlineGame() && !state.online.started)) resetGame();
  else updateSelectionUi();
```

14) Topish:

```js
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
```

Almashtirish:

```js
function setPlay(play) {
  if (play === playKey()) return;
  if (isOnlineGame()) leaveOnline();
  if (play === "two") {
    state.twoChoice = "two";
    setMode(2);
  } else if (play === "online") {
    state.twoChoice = "online";
    state.opponent = "online";
    setMode(1);
    resetGame();
  } else if (play === "computer") {
    state.opponent = state.soloOpponent = "computer";
    saveSettings();
    setMode(1);
    resetGame();   // kompyuterga qarshi o'yin har doim noldan boshlanadi
  } else {
    state.opponent = state.soloOpponent = "self";
    saveSettings();
    setMode(1);    // pozitsiya saqlanadi
  }
}

// Bosh sahifadagi "Bir kishi" / "Ikki kishi" kartalari: oxirgi tanlangan ichki variantga qaytadi.
function chooseCard(mode) {
  setPlay(mode === 2 ? state.twoChoice : state.soloOpponent);
}
```

15) Topish:

```js
function isHumanTurn() {
  return !isComputerGame() || state.turn === state.humanColor;
}
```

Almashtirish:

```js
function isHumanTurn() {
  if (isOnlineGame()) return state.online.started && !state.resignedBy && state.turn === state.humanColor;
  return !isComputerGame() || state.turn === state.humanColor;
}
```


**Taslim bo'lish o'yinni tugatadi**

16) Topish:

```js
  const result = evaluatePosition(state.board, state.turn, positionCtx());
  state.checkSquares = result.checks.map((p) => moveKey(p.row, p.col));

  if (result.status === "checkmate") {
```

Almashtirish:

```js
  const result = evaluatePosition(state.board, state.turn, positionCtx());
  state.checkSquares = result.checks.map((p) => moveKey(p.row, p.col));

  if (state.resignedBy) {
    state.gameOver = true;
    state.gameOverText = (state.resignedBy === state.humanColor ? "Siz taslim bo‘ldingiz." : "Do‘stingiz taslim bo‘ldi.")
      + "\n" + (state.resignedBy === "w" ? "Qora" : "Oq") + " g‘alaba qozondi.";
  } else if (result.status === "checkmate") {
```


**`commitMove` o'z yurishimizni do'stga yuboradi**

17) Topish:

```js
  const isPromotion = isPromotionMove(movingPiece, to);
  state.moves.push(moveToUci(from, to, isPromotion ? promoType : null));
```

Almashtirish:

```js
  const isPromotion = isPromotionMove(movingPiece, to);
  const mover = state.turn;
  const uci = moveToUci(from, to, isPromotion ? promoType : null);
  state.moves.push(uci);
```

18) Topish:

```js
  playMoveSound({ isCapture, isPromotion, isCastle: Boolean(to.castle) });
  maybeStartComputerTurn();
}
```

Almashtirish:

```js
  playMoveSound({ isCapture, isPromotion, isCastle: Boolean(to.castle) });
  if (isOnlineGame() && mover === state.humanColor) sendNet(netMsg.move(uci, state.moves.length));
  maybeStartComputerTurn();
}
```


**`resetGame`**

19) Topish:

```js
  state.moves = [];
  state.humanColor = state.colorChoice === "random"
    ? (Math.random() < 0.5 ? "w" : "b")
    : state.colorChoice;
  setOrientation(isComputerGame() ? state.humanColor : "w");
```

Almashtirish:

```js
  state.moves = [];
  state.resignedBy = null;
  state.humanColor = state.colorChoice === "random"
    ? (Math.random() < 0.5 ? "w" : "b")
    : state.colorChoice;
  setOrientation(seatColor());
```


**Holat qatori, "Yangi o'yin" tugmasi matni, "Aloqa uzildi" oynasi**

20) Topish:

```js
  if (state.computerError) text += " | " + state.computerError;
  if (state.promotion) {
```

Almashtirish:

```js
  if (isOnlineGame()) text = onlineStatusText() + " | " + text;
  if (state.computerError) text += " | " + state.computerError;
  if (state.promotion) {
```

21) Topish:

```js
  setText(turnText, "Navbat: " + colorName(state.turn));
  turnBadge.dataset.turn = state.turn;
```

Almashtirish:

```js
  setText(turnText, "Navbat: " + colorName(state.turn));
  turnBadge.dataset.turn = state.turn;
  setText(newGameBtn, newGameLabel());
  newGameBtn.disabled = isOnlineGame() && !state.online.started;
  renderNetNotice();
```


**D-panel**

22) Topish:

```js
    "Raqib: " + (isComputerGame() ? "kompyuter, " + state.level + "-daraja, siz — " + colorName(state.humanColor) : "o‘zim"),
```

Almashtirish:

```js
    "Raqib: " + opponentDebugText(),
```

23) Topish:

```js
function debugLines() {
```

Almashtirish:

```js
function opponentDebugText() {
  if (isComputerGame()) return "kompyuter, " + state.level + "-daraja, siz — " + colorName(state.humanColor);
  if (isOnlineGame()) return "online (" + (state.online.role || "-") + ", " + state.online.status + "), siz — " + colorName(state.humanColor);
  return "o‘zim";
}

function debugLines() {
```


**Do'st ko'tarib turgan dona (`#dragPiece`)**

24) Topish:

```js
  const carry = robotCarrying() ? state.robot : null;
  let dragX = null;
```

Almashtirish:

```js
  const carry = robotCarrying() ? state.robot : null;
  const friend = carry ? null : friendCarry();
  let dragX = null;
```

25) Topish:

```js
  } else if (carry) {
    dragX = carry.frame.x;
    dragY = carry.frame.y;
    dragPiece = carry.piece;
  }
```

Almashtirish:

```js
  } else if (carry) {
    dragX = carry.frame.x;
    dragY = carry.frame.y;
    dragPiece = carry.piece;
  } else if (friend) {
    dragX = state.friendHand.x * size;
    dragY = state.friendHand.y * size;
    dragPiece = friend.piece;
  }
```


**Do'st qo'li soyasi**

26) Topish:

```js
  const robot = state.robot && state.robot.frame;
  const parts = visible.map((t) => t.id + ":" + t.resultSeq + ":" + Math.round(t.smoothX) + "," + Math.round(t.smoothY));
  if (robot) parts.push("r:" + Math.round(robot.x) + "," + Math.round(robot.y) + "," + robot.pinch.toFixed(2));
```

Almashtirish:

```js
  const robot = state.robot && state.robot.frame;
  // Do'st qo'li ham soya o'chirilgan bo'lsa ko'rinadi: u do'st nima qilayotganining yagona ko'rsatkichi.
  const friend = isOnlineGame() && friendHandVisible() && state.friendHand.pts ? state.friendHand : null;
  const parts = visible.map((t) => t.id + ":" + t.resultSeq + ":" + Math.round(t.smoothX) + "," + Math.round(t.smoothY));
  if (robot) parts.push("r:" + Math.round(robot.x) + "," + Math.round(robot.y) + "," + robot.pinch.toFixed(2));
  if (friend) parts.push("f:" + friend.seq);
```

27) Topish:

```js
    paintHand(shadowCtx, poseToBoard(pinchPose(robot.pinch), robot.x, robot.y, cell, true), cell, HAND_STYLES.robot);
  }
  shadowCtx.globalAlpha = 1;
```

Almashtirish:

```js
    paintHand(shadowCtx, poseToBoard(pinchPose(robot.pinch), robot.x, robot.y, cell, true), cell, HAND_STYLES.robot);
  }
  if (friend) {
    shadowCtx.globalAlpha = 0.8;
    paintHand(shadowCtx, poseToBoard(friend.pts, friend.x * size, friend.y * size, cell, true), cell, HAND_STYLES.friend);
  }
  shadowCtx.globalAlpha = 1;
```


**`renderBoard`: do'st ko'targan dona katagida ko'rinmaydi**

28) Topish:

```js
  const originSq = state.drag.active ? state.drag.from : (state.promotion ? state.promotion.from : null);
```

Almashtirish:

```js
  const originSq = state.drag.active ? state.drag.from : (state.promotion ? state.promotion.from : null);
  const friend = friendCarry();
```

29) Topish:

```js
    const robotLifted = robotCarrying() && state.robot.move.from.row === row && state.robot.move.from.col === col;
    const hiddenByDrag = (state.drag.active && isOrigin) || robotLifted;
```

Almashtirish:

```js
    const robotLifted = robotCarrying() && state.robot.move.from.row === row && state.robot.move.from.col === col;
    const friendLifted = Boolean(friend && friend.square.row === row && friend.square.col === col);
    const hiddenByDrag = (state.drag.active && isOrigin) || robotLifted || friendLifted;
```


**Havola orqali kelgan do'st kamera yoqilgach ulanadi**

30) Topish:

```js
  setText(enableCameraBtn, "O‘yinga o‘tish");
  renderWarmup();
}
```

Almashtirish:

```js
  setText(enableCameraBtn, "O‘yinga o‘tish");
  renderWarmup();
  // Havola orqali kelgan do'st kamerani yoqqach o'yinga ulanadi.
  if (isOnlineGame() && state.online.joinCode && !state.online.role) joinRoom(state.online.joinCode);
}
```


**`uiStateKey`**

31) Topish:

```js
    state.opponent, state.level, state.thinking, state.computerError,
    state.robot ? state.robot.phase : ""];
```

Almashtirish:

```js
    state.opponent, state.level, state.thinking, state.computerError,
    state.robot ? state.robot.phase : ""];
  if (isOnlineGame()) {
    const o = state.online;
    const friend = friendCarry();
    parts.push(o.status, o.started, o.game, o.localRematch, o.remoteRematch, o.error, state.resignedBy,
      performance.now() < o.confirmResignUntil, friend ? friend.square.row + "," + friend.square.col : "");
  }
```


**Kadr tsikli: qo'lni yuborish va do'st soyasini chizish**

32) Topish:

```js
  updateInteractionTransitions();

  // Ekran 60–120 Hz
```

Almashtirish:

```js
  updateInteractionTransitions();
  maybeSendHand(ts);

  // Ekran 60–120 Hz
```

33) Topish:

```js
  } else if (state.robot) {
    drawHandShadows();
  }
```

Almashtirish:

```js
  } else if (state.robot || isOnlineGame()) {
    drawHandShadows();
  }
```


**`setMode`**

34) Topish:

```js
  setOrientation(isComputerGame() ? state.humanColor : "w");
  updateSelectionUi();

  if (hands)
```

Almashtirish:

```js
  setOrientation(seatColor());
  updateSelectionUi();

  if (hands)
```


**`boot`: havoladagi kod va tugmalar**

35) Topish:

```js
  loadSettings();
  setMode(1);
  resetGame();
  enableCameraBtn.addEventListener("click", onRailButton);
  newGameBtn.addEventListener("click", resetGame);
```

Almashtirish:

```js
  loadSettings();
  setMode(1);
  resetGame();
  const joinCode = readJoinCode(typeof location !== "undefined" ? location.search : "");
  if (joinCode) applyJoinCode(joinCode);
  enableCameraBtn.addEventListener("click", onRailButton);
  newGameBtn.addEventListener("click", onNewGameButton);
  lobbyEls.inviteBtn.addEventListener("click", hostRoom);
  lobbyEls.cancelBtn.addEventListener("click", cancelRoom);
  lobbyEls.copyBtn.addEventListener("click", copyInviteLink);
  lobbyEls.shareBtn.addEventListener("click", shareInviteLink);
  lobbyEls.joinForm.addEventListener("submit", (e) => {
    e.preventDefault();
    joinRoom(lobbyEls.joinInput.value);
  });
  netRetryBtn.addEventListener("click", retryOnline);
  netLocalBtn.addEventListener("click", () => setPlay("two"));
```

36) Topish:

```js
    btn.addEventListener("click", () => setMode(Number(btn.dataset.mode)));
```

Almashtirish:

```js
    btn.addEventListener("click", () => chooseCard(Number(btn.dataset.mode)));
```


**Test eksporti**

37) Topish:

```js
  setOpponent, setColorChoice, setLevel, setPlay,
```

Almashtirish:

```js
  setOpponent, setColorChoice, setLevel, setPlay, chooseCard,
  setNetFactory, hostRoom, joinRoom, cancelRoom, retryOnline, applyJoinCode, onNewGameButton, friendCarry,
```

- [ ] **Step 4: Online bo'limini qo'shish**

`function initBoardDom() {` dan **oldin** qo'ying (bo'sh qator bilan):

```js
// ---------- Online (do'st bilan) ----------
const NET_ERRORS = {
  "not-found": "Bunday o‘yin topilmadi. Kodni tekshiring yoki do‘stingizdan yangi havola so‘rang.",
  network: "Ulanib bo‘lmadi. Internetni tekshiring yoki «Bir kamerada» o‘ynang.",
  unsupported: "Brauzeringiz online o‘yinni qo‘llab-quvvatlamaydi.",
  full: "Bu o‘yin allaqachon boshlangan.",
  version: "Do‘stingiz saytning boshqa versiyasida — ikkalangiz ham sahifani yangilang.",
  "id-taken": "Xona ochib bo‘lmadi — qayta urinib ko‘ring.",
  lib: "Online kutubxonasini yuklab bo‘lmadi. Sahifani yangilang.",
  "bad-code": "Kod 6 ta belgidan iborat (masalan, K7Q2XM)."
};
const HAND_SEND_MS = 66;          // qo'l ma'lumoti sekundiga ko'pi bilan ~15 marta
const FRIEND_HAND_TTL_MS = 1500;  // shuncha vaqt yangilanmasa do'st qo'li yashiriladi

let createNetImpl = (onEvent) => loadPeerLibrary().then((Peer) => createOnline({
  createPeer: (id) => new Peer(id, PEER_OPTIONS),
  onEvent
}));
let net = null;
let netSeq = 0;
let lastHandKey = "";
let lastHandSentAt = -Infinity;

function setNetFactory(factory) {
  createNetImpl = factory;
}

function sendNet(message) {
  return Boolean(net && net.send(message));
}

function pageHref() {
  return typeof location !== "undefined" ? location.href : "http://localhost:8000/";
}

// Eski ulanishni yopib, yangisini ochadi. netSeq — eskirgan ulanish hodisalarini e'tiborsiz qoldirish uchun.
function openNet(role, start, extra = {}) {
  closeNet();
  state.online = {
    ...freshOnline(), joinCode: state.online.joinCode, ...extra,
    role, status: role === "host" ? "opening" : "connecting"
  };
  const id = ++netSeq;
  Promise.resolve()
    .then(() => createNetImpl((ev) => { if (id === netSeq) onNetEvent(ev); }))
    .then((n) => {
      if (id !== netSeq) {
        n.close();
        return;
      }
      net = n;
      start(n);
    })
    .catch((err) => {
      if (id !== netSeq) return;
      console.error("Online kutubxonasi xatosi:", err);
      state.online.status = "failed";
      state.online.error = NET_ERRORS.lib;
      refreshOnlineUi();
    });
  refreshOnlineUi();
}

function closeNet() {
  netSeq += 1;
  if (net) net.close();
  net = null;
  state.friendHand = null;
  lastHandKey = "";
}

function hostRoom() {
  if (!isOnlineGame()) setPlay("online");
  resetGame();   // "Tasodifiy" rang shu yerda tanlanadi
  openNet("host", (n) => n.host());
}

function joinRoom(text) {
  const code = normalizeRoomCode(text);
  if (!code) {
    state.online.error = NET_ERRORS["bad-code"];
    refreshOnlineUi();
    return;
  }
  if (!isOnlineGame()) setPlay("online");
  openNet("guest", (n) => n.join(code), { code, joinCode: code });
}

function cancelRoom() {
  closeNet();
  state.online = freshOnline();
  refreshOnlineUi();
}

// Online'dan chiqish (boshqa rejim tanlanganda): o'yin davom etayotgan bo'lsa — taslim.
function leaveOnline() {
  if (state.online.started && !state.gameOver) sendNet(netMsg.resign());
  closeNet();
  state.online = freshOnline();
  state.opponent = state.soloOpponent;
}

function applyJoinCode(code) {
  setPlay("online");
  state.online.joinCode = code;
  lobbyEls.joinInput.value = code;
  refreshOnlineUi();
}

function retryOnline() {
  const o = state.online;
  if (o.status === "lost" && net) net.retry();
  else if (o.role === "guest" && o.code) joinRoom(o.code);
  else hostRoom();
}

function onNetEvent(ev) {
  const o = state.online;
  o.notice = "";
  if (ev.type === "status") {
    o.status = ev.status;
    if (ev.status === "connected") o.error = "";
  } else if (ev.type === "room") {
    o.code = ev.code;
    o.link = inviteUrl(pageHref(), ev.code);
  } else if (ev.type === "ready") {
    onNetReady();
  } else if (ev.type === "message") {
    onNetMessage(ev.msg);
  } else if (ev.type === "error") {
    o.error = NET_ERRORS[ev.code] || NET_ERRORS.network;
  }
  refreshOnlineUi();
}

// Salomlashish tugadi (birinchi marta yoki qayta ulanganda).
function onNetReady() {
  const o = state.online;
  if (o.role === "host") {
    if (!o.started) {
      o.started = true;
      o.game = 1;
      o.hostColor = state.humanColor;
    }
    sendNet(netMsg.start(o.hostColor, o.game, state.moves, state.resignedBy));
  } else if (state.resignedBy && state.resignedBy === state.humanColor) {
    // Taslim bo'lish xabari uzilish paytida yo'qolgan bo'lishi mumkin.
    sendNet(netMsg.resign());
  }
}

function onNetMessage(m) {
  const o = state.online;
  if (m.t === "start") {
    if (o.role === "guest") applyStart(m);
    return;
  }
  if (m.t === "sync") {
    // Taklif qiluvchi — asosiy: so'rovga o'z ro'yxati bilan javob beradi. Mehmon kelgan ro'yxatni oladi.
    if (o.role === "host") sendNet(netMsg.sync(state.moves));
    else if (m.moves) loadOnlinePosition(m.moves, true);
    return;
  }
  if (!o.started) return;
  if (m.t === "move") {
    if (state.resignedBy) return;
    const d = checkIncomingMove(state, m, state.humanColor);
    if (d.action === "apply") {
      if (state.friendHand) state.friendHand.g = null;
      commitMove(d.move.from, d.move.to, d.move.promoType || "Q");
    } else if (d.action === "sync") {
      sendNet(netMsg.sync(state.moves));
    }
  } else if (m.t === "hand") {
    setFriendHand(m);
  } else if (m.t === "resign") {
    if (state.resignedBy || state.gameOver) return;
    state.resignedBy = oppositeColor(state.humanColor);
    cancelGrab();
    state.promotion = null;
    updateGameStateFlags();
    sfx.gameOver(true);
  } else if (m.t === "rematch") {
    o.remoteRematch = true;
    if (o.role === "host" && o.localRematch) startNextOnlineGame();
  }
}

// Mehmon: o'yin boshlandi yoki qayta ulangandan keyin holat keldi.
function applyStart(m) {
  const o = state.online;
  const sameGame = o.started && m.game === o.game;
  const local = state.moves.slice();
  o.started = true;
  o.game = m.game;
  o.hostColor = m.hostColor;
  if (!sameGame) {
    o.localRematch = false;
    o.remoteRematch = false;
  }
  state.humanColor = oppositeColor(m.hostColor);
  state.resignedBy = m.resigned || (sameGame ? state.resignedBy : null);
  loadOnlinePosition(m.moves, sameGame, local);
  setOrientation(state.humanColor);
}

// Pozitsiyani yurishlar ro'yxatidan tiklaydi. allowResend: bizdagi bitta o'z yurishimiz do'stga
// yetib bormagan bo'lsa, uni qayta qilamiz (commitMove uni yana yuboradi).
function loadOnlinePosition(moves, allowResend, local = state.moves.slice()) {
  const pos = replayMoves(moves);
  if (!pos) return;
  cancelGrab();
  state.promotion = null;
  state.board = pos.board;
  state.turn = pos.turn;
  state.castling = pos.castling;
  state.enPassant = pos.enPassant;
  state.moves = pos.moves;
  state.boardVersion += 1;
  updateGameStateFlags();
  renderBoard();
  if (!allowResend) return;
  const { resend } = reconcile(local, moves, state.humanColor);
  const move = resend && uciToMove(state.board, positionCtx(), resend, state.turn);
  if (move && !state.gameOver) commitMove(move.from, move.to, move.promoType || "Q");
}

// Taklif qiluvchi: ikkalasi rozi — yangi o'yin, ranglar almashadi.
function startNextOnlineGame() {
  const o = state.online;
  o.game += 1;
  o.hostColor = oppositeColor(o.hostColor);
  o.localRematch = false;
  o.remoteRematch = false;
  state.resignedBy = null;
  state.humanColor = o.hostColor;
  loadOnlinePosition([], false);
  setOrientation(state.humanColor);
  sendNet(netMsg.start(o.hostColor, o.game, [], null));
}

// "Yangi o'yin" tugmasi online'da: o'yin paytida — taslim bo'lish (ikki marta bosiladi), tugagach — qayta o'ynash.
function onNewGameButton() {
  if (!isOnlineGame()) {
    resetGame();
    return;
  }
  const o = state.online;
  if (!o.started) return;
  if (!state.gameOver) {
    const now = performance.now();
    if (now > o.confirmResignUntil) {
      o.confirmResignUntil = now + 3000;
    } else {
      o.confirmResignUntil = 0;
      state.resignedBy = state.humanColor;
      cancelGrab();
      state.promotion = null;
      updateGameStateFlags();
      sfx.gameOver(true);
      sendNet(netMsg.resign());
    }
  } else if (!o.localRematch) {
    o.localRematch = true;
    sendNet(netMsg.rematch());
    if (o.role === "host" && o.remoteRematch) startNextOnlineGame();
  }
  refreshOnlineUi();
}

function newGameLabel() {
  if (!isOnlineGame()) return "Yangi o‘yin";
  const o = state.online;
  if (!state.gameOver) return performance.now() < o.confirmResignUntil ? "Rostdan taslim?" : "Taslim bo‘lish";
  if (o.localRematch) return "Javob kutilmoqda…";
  return o.remoteRematch ? "Qayta o‘ynash ✓" : "Qayta o‘ynash";
}

// O'z qo'limizni do'stga yuboramiz: faqat o'zgarganda va ~15 marta/s dan ko'p emas.
function maybeSendHand(ts) {
  if (!isOnlineGame() || !state.online.started || state.online.status !== "connected") return;
  const t = trackers.solo;
  const visible = t.handDetected && t.landmarks && t.normX != null;
  const grab = state.drag.active && state.drag.from ? squareName(state.drag.from) : null;
  const key = visible ? t.resultSeq + ":" + grab : "none";
  if (key === lastHandKey || ts - lastHandSentAt < HAND_SEND_MS) return;
  lastHandKey = key;
  lastHandSentAt = ts;
  if (!visible) {
    sendNet(netMsg.noHand());
    return;
  }
  const p = orientPoint(clamp(t.normX, 0, 1), clamp(t.normY, 0, 1), state.orientation);
  const r3 = (n) => Math.round(n * 1000) / 1000;
  sendNet(netMsg.hand(r3(p.x), r3(p.y), packHand(t.landmarks), grab));
}

function setFriendHand(m) {
  if (m.x === null) {
    state.friendHand = null;
    return;
  }
  const p = orientPoint(m.x, m.y, state.orientation);
  const seq = state.friendHand ? state.friendHand.seq + 1 : 1;
  state.friendHand = { x: p.x, y: p.y, pts: m.lm ? unpackHand(m.lm) : null, g: m.g, at: performance.now(), seq };
}

function friendHandVisible() {
  return Boolean(state.friendHand && performance.now() - state.friendHand.at < FRIEND_HAND_TTL_MS);
}

// Do'st hozir ushlab turgan dona: { square, piece } yoki null.
function friendCarry() {
  const fh = state.friendHand;
  if (!fh || !fh.g || !isOnlineGame() || !state.online.started || state.resignedBy) return null;
  if (state.turn === state.humanColor || !friendHandVisible()) return null;
  const square = parseSquare(fh.g);
  const piece = state.board[square.row][square.col];
  if (!piece || pieceColor(piece) === state.humanColor) return null;
  return { square, piece };
}

function onlineStatusText() {
  const o = state.online;
  if (o.status === "failed") return o.error || NET_ERRORS.network;
  if (o.status === "lost") return "Aloqa uzildi";
  if (o.status === "reconnecting") return o.role === "host" ? "Do‘stingiz uzildi — kutilmoqda…" : "Aloqa uzildi — qayta ulanmoqda…";
  if (!o.started) {
    if (o.role === "host") return o.code ? "Do‘stingiz kutilmoqda… Kod: " + o.code : "Xona ochilmoqda…";
    return o.role === "guest" ? "Ulanmoqda…" : "Online: do‘stni taklif qiling yoki kod bilan qo‘shiling";
  }
  if (state.gameOver) {
    if (o.localRematch) return "Do‘stingiz javobi kutilmoqda…";
    return o.remoteRematch ? "Do‘stingiz qayta o‘ynashni taklif qilmoqda" : "O‘yin tugadi";
  }
  return isHumanTurn() ? "Sizning navbatingiz" : "Do‘stingiz yurmoqda…";
}

function lobbyStatusText() {
  const o = state.online;
  if (o.notice) return o.notice;
  if (o.error) return o.error;
  if (o.status === "opening") return "Xona ochilmoqda…";
  if (o.status === "waiting") return "Havolani do‘stingizga yuboring. Do‘stingiz kutilmoqda…";
  if (o.status === "connecting") return "Ulanmoqda…";
  if (o.status === "connected") return "Ulandi! Kamerani yoqing va o‘yinga o‘ting.";
  if (o.status === "reconnecting") return "Aloqa uzildi — qayta ulanmoqda…";
  if (o.status === "lost") return "Aloqa uzildi.";
  return o.joinCode ? "Kamerani yoqing — o‘yinga avtomatik ulanasiz." : "";
}

function renderLobby() {
  const o = state.online;
  const L = lobbyEls;
  const hosting = o.role === "host";
  L.inviteCard.hidden = !o.joinCode || hosting;
  setText(L.inviteCode, o.joinCode);
  L.inviteBtn.hidden = hosting;
  L.roomBox.hidden = !(hosting && o.code);
  setText(L.roomCode, o.code);
  if (L.roomLink.value !== o.link) L.roomLink.value = o.link;
  L.shareBtn.hidden = !(typeof navigator !== "undefined" && navigator.share);
  L.joinForm.hidden = hosting;
  setText(L.status, lobbyStatusText());
}

function renderNetNotice() {
  const o = state.online;
  const show = isOnlineGame() && state.phase === "game" && (o.status === "lost" || o.status === "failed");
  netNoticeEl.classList.toggle("hidden", !show);
  if (show) setText(netNoticeText, o.status === "lost" ? "Aloqa uzildi — do‘stingiz qaytmadi." : (o.error || NET_ERRORS.network));
}

function refreshOnlineUi() {
  updateSelectionUi();
  updateStatusLine();
}

function copyInviteLink() {
  const link = state.online.link;
  if (!link) return;
  const selectLink = () => {
    lobbyEls.roomLink.focus();
    lobbyEls.roomLink.select();
  };
  const clip = typeof navigator !== "undefined" && navigator.clipboard;
  if (!clip || !clip.writeText) {
    selectLink();
    return;
  }
  clip.writeText(link).then(() => {
    state.online.notice = "Havola nusxalandi — do‘stingizga yuboring.";
    refreshOnlineUi();
  }, selectLink);
}

function shareInviteLink() {
  if (typeof navigator === "undefined" || !navigator.share || !state.online.link) return;
  navigator.share({ title: "CV Chess", text: "Keling, qo‘l bilan shaxmat o‘ynaymiz!", url: state.online.link }).catch(() => {});
}
```

- [ ] **Step 5: Sintaksis va testlar**

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
node --check js/main.js
node --test tests/online-game.test.js 2>&1 | grep -E "^ℹ (pass|fail)"
node --test tests/ 2>&1 | grep -E "^ℹ (pass|fail)"
```

Kutiladi: `ℹ pass 14` / `ℹ fail 0`; hammasi `ℹ pass 123`, `ℹ fail 0`.

- [ ] **Step 6: Commit**

```bash
git add js/main.js tests/online-game.test.js
git commit -m "Online play: invite and join, move and hand exchange, resign, rematch, reconnect UI

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: README va spec

**Files:**
- Modify: `README.md`, `docs/superpowers/specs/2026-12-02-online-play-design.md`

- [ ] **Step 1: README — ikkala tilda**

Quyidagi skript har bir o'zgartirishni aniq matn bo'yicha qiladi (matn topilmasa to'xtaydi):

```bash
cd /Users/macshop/VisualStudioCodeProjects/Shaxmat
python3 - <<'PYEOF'
p = "README.md"
s = open(p).read()
def rep(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)

# --- English
rep("""- Play against Stockfish 19 (five levels, your choice of colour); the computer moves with its own animated hand
""", """- Play against Stockfish 19 (five levels, your choice of colour); the computer moves with its own animated hand
- Play online with a friend: send an invite link, each of you plays one colour with your own camera; moves and a live hand-skeleton shadow go straight between the two browsers (WebRTC), never video
""")
rep("""(`engine`, `tracking`, `pieces`, `sound`, `ai`, `handShadow`, `main`) with 81 automated tests""",
    """(`engine`, `tracking`, `pieces`, `sound`, `ai`, `net`, `handShadow`, `main`) with 123 automated tests""")
rep("""| 🤖 Computer | **1 player → Computer:** play White, Black or a random side against Stockfish 19, five levels; the computer moves with its own animated hand |
""", """| 🤖 Computer | **1 player → Computer:** play White, Black or a random side against Stockfish 19, five levels; the computer moves with its own animated hand |
| 🌐 Online | **2 players → Online:** invite a friend with a link; each plays one colour with their own camera and sees the friend's moves and hand shadow. Resign, rematch (colours swap), automatic reconnect after short drops |
""")
rep("""| 🔒 Privacy | Video is processed in the browser only and never uploaded |""",
    """| 🔒 Privacy | Video is processed in the browser only and never uploaded; online games send only moves and the 21-point hand skeleton |""")
rep("""2. Choose **1** or **2** players. In 1-player mode you can pick **Computer**, plus your colour and level.
""", """2. Choose **1** or **2** players. In 1-player mode you can pick **Computer**, plus your colour and level. In 2-player mode pick **Bir kamerada** (one camera) or **Online**: click **"Do‘stni taklif qilish"** and send the link, or type your friend's code and click **"Qo‘shilish"**.
""")
rep("""| Computer opponent | [Stockfish 19](https://stockfishchess.org) lite, single-threaded WASM, in a Web Worker (`vendor/stockfish/`, GPL-3.0) |
""", """| Computer opponent | [Stockfish 19](https://stockfishchess.org) lite, single-threaded WASM, in a Web Worker (`vendor/stockfish/`, GPL-3.0) |
| Online play | [PeerJS](https://peerjs.com) 1.5.5 — WebRTC data channel (`vendor/peerjs/`, MIT). The free PeerJS server only introduces the two browsers (it sees the room code and IP addresses); after that data flows directly, or through PeerJS's public TURN relay on strict networks |
""")
rep("""| Tests | Node.js built-in `node:test` (81 tests) |""", """| Tests | Node.js built-in `node:test` (123 tests) |""")
rep("""│   ├── ai/computer.js  # Talks to Stockfish in a Web Worker
""", """│   ├── ai/computer.js  # Talks to Stockfish in a Web Worker
│   ├── net/protocol.js # Online messages, invite codes, replaying moves (pure)
│   ├── net/online.js   # PeerJS connection: rooms, handshake, ping, reconnect
""")
rep("""├── tests/              # node:test suites: engine, tracking, Stockfish/UCI, full game flow
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), unmodified, with its licence
""", """├── tests/              # node:test suites: engine, tracking, Stockfish/UCI, online, full game flow
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), unmodified, with its licence
├── vendor/peerjs/      # PeerJS 1.5.5 (MIT), unmodified, with its licence
""")

# --- O'zbekcha
rep("""- Stockfish 19 ga qarshi o'ynash (5 daraja, rangni tanlash mumkin); kompyuter o'z "qo'li" bilan yuradi
""", """- Stockfish 19 ga qarshi o'ynash (5 daraja, rangni tanlash mumkin); kompyuter o'z "qo'li" bilan yuradi
- Do'st bilan online o'ynash: taklif havolasini yuborasiz, har kim o'z kamerasi bilan bitta rangni o'ynaydi; yurishlar va jonli qo'l skeleti soyasi ikki brauzer o'rtasida to'g'ridan-to'g'ri (WebRTC) boradi, video emas
""")
rep("""(`engine`, `tracking`, `pieces`, `sound`, `ai`, `handShadow`, `main`), 81 ta avtomatik test""",
    """(`engine`, `tracking`, `pieces`, `sound`, `ai`, `net`, `handShadow`, `main`), 123 ta avtomatik test""")
rep("""| 🤖 Kompyuter | **1 kishi → Kompyuter:** oq, qora yoki tasodifiy rangda Stockfish 19 ga qarshi, 5 daraja; kompyuter o'z "qo'li" bilan yuradi |
""", """| 🤖 Kompyuter | **1 kishi → Kompyuter:** oq, qora yoki tasodifiy rangda Stockfish 19 ga qarshi, 5 daraja; kompyuter o'z "qo'li" bilan yuradi |
| 🌐 Online | **2 kishi → Online:** do'stingizni havola bilan taklif qilasiz; har kim o'z kamerasi bilan bitta rangni o'ynaydi va do'stining yurishlari hamda qo'l soyasini ko'radi. Taslim bo'lish, qayta o'ynash (ranglar almashadi), qisqa uzilishdan keyin o'zi qayta ulanadi |
""")
rep("""| 🔒 Maxfiylik | Video faqat brauzerda qayta ishlanadi, hech qayerga yuborilmaydi |""",
    """| 🔒 Maxfiylik | Video faqat brauzerda qayta ishlanadi, hech qayerga yuborilmaydi; online o'yinda faqat yurishlar va 21 nuqtali qo'l skeleti boradi |""")
rep("""2. **1** yoki **2** kishilik rejimni tanlang. 1 kishilik rejimda **Kompyuter**, o'z rangingiz va darajangizni tanlash mumkin.
""", """2. **1** yoki **2** kishilik rejimni tanlang. 1 kishilik rejimda **Kompyuter**, o'z rangingiz va darajangizni tanlash mumkin. 2 kishilik rejimda **Bir kamerada** yoki **Online**ni tanlang: **"Do‘stni taklif qilish"**ni bosib havolani yuboring yoki do'stingiz bergan kodni yozib **"Qo‘shilish"**ni bosing.
""")
rep("""| Kompyuter raqib | [Stockfish 19](https://stockfishchess.org) lite, bir oqimli WASM, Web Worker ichida (`vendor/stockfish/`, GPL-3.0) |
""", """| Kompyuter raqib | [Stockfish 19](https://stockfishchess.org) lite, bir oqimli WASM, Web Worker ichida (`vendor/stockfish/`, GPL-3.0) |
| Online o'yin | [PeerJS](https://peerjs.com) 1.5.5 — WebRTC data channel (`vendor/peerjs/`, MIT). PeerJS'ning bepul serveri faqat ikki brauzerni tanishtiradi (xona kodi va IP manzillarni ko'radi); keyin ma'lumot to'g'ridan-to'g'ri, qattiq tarmoqlarda esa PeerJS'ning ommaviy TURN serveri orqali boradi |
""")
rep("""| Testlar | Node.js'ning o'z `node:test` vositasi (81 ta test) |""", """| Testlar | Node.js'ning o'z `node:test` vositasi (123 ta test) |""")
rep("""│   ├── ai/computer.js  # Web Worker'dagi Stockfish bilan suhbat
""", """│   ├── ai/computer.js  # Web Worker'dagi Stockfish bilan suhbat
│   ├── net/protocol.js # Online xabarlar, taklif kodi, yurishlarni qayta o'ynash (toza)
│   ├── net/online.js   # PeerJS ulanishi: xona, salomlashish, ping, qayta ulanish
""")
rep("""├── tests/              # node:test testlari: qoidalar, kuzatuv, Stockfish/UCI, to'liq o'yin oqimi
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), o'zgartirilmagan, litsenziyasi bilan
""", """├── tests/              # node:test testlari: qoidalar, kuzatuv, Stockfish/UCI, online, to'liq o'yin oqimi
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), o'zgartirilmagan, litsenziyasi bilan
├── vendor/peerjs/      # PeerJS 1.5.5 (MIT), o'zgartirilmagan, litsenziyasi bilan
""")
open(p, "w").write(s)
print("README yangilandi")
PYEOF
grep -n "123\|net/\|peerjs" README.md
```

Kutiladi: `README yangilandi`, keyin test soni (4 joyda 123) va yangi qatorlar.

- [ ] **Step 2: Spec — holat va farqlar**

`docs/superpowers/specs/2026-12-02-online-play-design.md` da:
- `Ulanish` bo'limidagi "STUN — PeerJS standarti; TURN yo'q, shuning uchun ba'zi qattiq tarmoqlarda (taxminan 10–15%) ulanish o'rnatilmasligi mumkin — bu ochiq aytiladi." gapini almashtiring:
  "PeerJS 1.5.5 standart sozlamasida Google STUN va PeerJS'ning ommaviy TURN serverlari (`eu-0/us-0.turn.peerjs.com`) bor; shunga qaramay ba'zi qattiq tarmoqlarda ulanish o'rnatilmasligi mumkin — bu ochiq aytiladi."
- Fayl oxiriga bo'lim qo'shing:

```markdown
## Amalga oshirishda aniqlangan o'zgarishlar

Reja: [2026-12-02-online-play.md](../plans/2026-12-02-online-play.md) — "Spec'dan farqlar" jadvali.
Qisqasi: `hello.token`, `start.game` va `start.resigned`, `hand.g`, `full` turi; `rematch` maydonsiz;
`sync` ikki tomonlama; qayta ulanganda `start`; "Aloqa uzildi" oynasida "Bir kamerada o'ynash";
taslim bo'lish ikki bosishda.
```

- [ ] **Step 3: Commit**

```bash
git add README.md docs/superpowers/specs/2026-12-02-online-play-design.md
git commit -m "README: online play with a friend, PeerJS, privacy; spec notes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Brauzerda tekshirish

Kamerasiz tekshiriladigan qismlar (ulanish, panel, start) shu yerda; haqiqiy o'yinni foydalanuvchi ikki qurilmada sinaydi.

- [ ] **Step 1: Serverni ishga tushirish**

`preview_start` `{ name: "cvchess" }` (`.claude/launch.json`, `serve.py` 8002-portda).

- [ ] **Step 2: Bosh sahifa paneli**

- "Ikki kishi" kartasi → "Qayerda: Bir kamerada / Online" qatori ko'rinadi, "Bir kishi" tanlovlari yashirinadi.
- "Online" → rang qatori, "Do‘stni taklif qilish", "Kod bilan" qatori va maxfiylik izohi ko'rinadi. Konsolda xato yo'q, PeerJS hali yuklanmagan (`read_network_requests` da `peerjs.min.js` yo'q).
- "Bir kishi" kartasi → avvalgi raqib tanlovi qaytadi.

- [ ] **Step 3: Ikki tab orasida ulanish**

1-tabda: "Online" → "Do‘stni taklif qilish". Kutiladi: `peerjs.min.js` yuklanadi, "Xona kodi: XXXXXX", havola `http://localhost:8002/?join=XXXXXX`, holat "Havolani do‘stingizga yuboring…".
2-tab (`tabs_create`) da shu havolani oching. Kutiladi: "Sizni o‘yinga taklif qilishdi (XXXXXX)" kartasi, "Online" tanlangan. "Kod bilan" maydoniga kod yozilgan — "Qo‘shilish" ni bosing.
Kutiladi: ikkala tabda holat "Ulandi! Kamerani yoqing va o‘yinga o‘ting." (`get_page_text` bilan), tarmoq so'rovlarida PeerJS brokeri (`0.peerjs.com`) ko'rinadi.

- [ ] **Step 4: Xato holatlari**

- 2-tabda noto'g'ri kod (`ZZZZZZ`) → "Bunday o‘yin topilmadi…".
- 3-tabda o'sha havola → "Bu o‘yin allaqachon boshlangan."
- 1-tabda "Bekor qilish" → panel boshlang'ich holatga qaytadi; 2-tabda ~30 s dan keyin "Aloqa uzildi."

- [ ] **Step 5: Natija**

`preview_stop`. Foydalanuvchiga: tekshirilgan narsalar ro'yxati va ikki qurilmada (masalan, kompyuter + telefon mobil internetda) sinash uchun buyruq va qadamlar. Yakuniy test soni: 123.

---

## Bajarish paytidagi tuzatishlar (brauzerda ikki tab bilan tekshirilganda topilgan)

- Taklif bilan kelgan yoki ulangan mehmonga "Rangingiz" qatori (`#onlineColorRow`) va "Do‘stni taklif qilish" tugmasi
  ko'rsatilmaydi — rangni taklif qiluvchi tanlaydi; ulangan mehmonda "Kod bilan" qatori ham yashiriladi.
- Mehmon belgisi (`token`) `sessionStorage` da xona kodi bo'yicha saqlanadi (`guestToken`): sahifa yangilansa ham taklif
  qiluvchi uni o'sha mehmon deb taniydi va `start` bilan o'yinni tiklaydi ("band" demaydi).
  `createNetImpl(onEvent, options)` ikkinchi argument oladi; test: "mehmon belgisi shu tabda saqlanadi…". Jami 124 test.
