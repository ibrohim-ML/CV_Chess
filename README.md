<p align="center">
  <strong>♚ CV Chess ♔</strong><br>
  <em>Touchless. Intuitive. Chess.</em>
</p>

<p align="center">
  Control the chessboard with nothing but your hand — <br>
  no mouse, no keyboard, no touchscreen. Just you and the camera.
</p>

<p align="center">
  <a href="https://ibrohim-ml.github.io/CV_Chess/"><strong>▶ O'ynash / Play now</strong></a>
  &nbsp;·&nbsp;
  <a href="#cv-chess-1">O'zbekcha</a>
</p>

<br>

---

# CV Chess

> **Camera-controlled chess, played by pinching pieces in mid-air**

CV Chess is a browser chess game. A webcam watches your hand with **MediaPipe Hands**: the point between your thumb and index fingertips is the cursor, a pinch picks a piece up, opening your fingers puts it down. Everything runs inside the browser — the video never leaves your device.

**Play it now:** **https://ibrohim-ml.github.io/CV_Chess/** (Chrome, allow the camera).

---

## 🆕 What's new

The first version was a single HTML file with basic piece movement and simple pinch control. Since then:

**Chess rules**
- Castling on both sides, with the "not out of, through or into check" rules and rights lost after king/rook moves
- En passant (only on the very next move)
- Stalemate, insufficient material, threefold repetition and the 50-move rule, not just checkmate
- Promotion to queen, rook, bishop **or** knight — pinch the piece you want on the board
- "Yangi o‘yin" (new game) button

**Hand control**
- Cursor moved to the thumb–index midpoint, so it stays still while you pinch
- Pinch measured relative to your palm size — works near or far from the camera
- One Euro filter: no jitter when still, no lag when moving fast
- The piece lands where your fingers *started* to open, and snaps to a nearby legal square ("magnet")
- Brief tracking loss no longer drops a held piece

**Modes, look and sound**
- 1-player and 2-player modes (two hands, two camera windows)
- Play against Stockfish 19 (five levels, your choice of colour); the computer moves with its own animated hand
- Play online with a friend: send an invite link, each of you plays one colour with your own camera; moves and a live hand-skeleton shadow go straight between the two browsers (WebRTC), never video
- New start screen: a walnut-framed camera "mirror" that teaches the gesture, then a short warm-up (hand found → pinch → release) before the game opens
- Classic tournament look: Staunton-style SVG pieces, maple/walnut board, coordinates on the frame
- Synthesized wooden sounds for moves, captures, castling, check and game end
- Translucent hand shadow on the board, debug panel with FPS
- Unfinished games survive a lost connection, a frozen tab or a closed browser: reopen the page and press **"Davom ettirish"** (continue). Kept for 1 week after the last move, deleted as soon as the game ends

**Engineering**
- Split into ES modules (`engine`, `tracking`, `pieces`, `sound`, `ai`, `net`, `saves`, `handShadow`, `main`) with 184 automated tests
- Pinned MediaPipe versions with Subresource Integrity (SRI) checks
- Rendering only on change, so hand tracking keeps its frame rate
- Clear camera error messages (permission, busy camera, no camera, insecure page)
- Hosted on GitHub Pages; `serve.py` for local development without stale-cache problems

---

## ✨ Features

| Area | What you get |
|------|--------------|
| ♟ Chess | Legal moves, check, checkmate, draws (stalemate, insufficient material, threefold repetition, 50 moves), castling, en passant, promotion with choice |
| ✋ Hand control | Thumb–index cursor, palm-relative pinch, One Euro smoothing, magnetic drop, tolerance for short tracking loss |
| 👥 Modes | **1 player:** one hand plays both sides. **2 players:** White uses the right hand and stands on the right, Black uses the left hand and stands on the left — each gets a camera window and a cursor |
| 🤖 Computer | **1 player → Computer:** play White, Black or a random side against Stockfish 19, five levels; the computer moves with its own animated hand |
| 🌐 Online | **2 players → Online:** invite a friend with a link; each plays one colour with their own camera and sees the friend's moves and hand shadow. Resign, rematch (colours swap), automatic reconnect after short drops |
| 💾 Saved games | Every move of an unfinished game is stored in this browser (`localStorage`). Continue solo, computer, two-player and online games from the same position; an online game reopens the same room, so the friend only has to come back. Unplayed for 1 week → deleted the next time the page is opened |
| 🎓 Onboarding | Start-screen mirror with the hand skeleton guide and a 3-step warm-up |
| 🪵 Look | Staunton SVG pieces, wooden board with walnut frame, coordinates on all four sides |
| 🔊 Sound | Wood-on-wood "tock" for moves, double knock for captures/castling, soft wooden notes for check and game end |
| 🔒 Privacy | Video is processed in the browser only and never uploaded; online games send only moves and the 21-point hand skeleton |

---

## 🎮 How to play

1. Open **https://ibrohim-ml.github.io/CV_Chess/** in Chrome.
2. Choose **1** or **2** players. In 1-player mode you can pick **Computer**, plus your colour and level. In 2-player mode pick **Bir kamerada** (one camera) or **Online**: click **"Do‘stni taklif qilish"** and send the link, or type your friend's code and click **"Qo‘shilish"**.
3. Click **"Kamerani yoqish"** and allow camera access.
4. Warm-up: show your hand → pinch → release. The game opens by itself (or click **"O‘yinga o‘tish"**).

| Action | Gesture |
|--------|---------|
| Move the cursor | Move your hand — the cursor is between thumb and index fingertips |
| Grab a piece | Pinch thumb and index together |
| Move it | Keep pinching and move to the target square (it is highlighted) |
| Drop it | Open your fingers |
| Choose a promotion piece | Pinch the piece shown on the board |

| Key | Action |
|-----|--------|
| `D` | Debug panel (FPS, pinch ratio, hand data) |
| `M` | Sound on / off |
| `S` | Hand shadow on / off |

**Tips:** good light, palm facing the camera, hand about 40–80 cm away.

---

## 🧰 Tech stack

| Layer | Technology |
|-------|-----------|
| Hand tracking | [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) `0.4.1675469240` + Camera Utils `0.3.1675466862`, pinned, with SRI |
| Smoothing & gestures | One Euro filter, palm-relative pinch with hysteresis, handedness-based player assignment |
| Chess engine | Pure JavaScript module (`js/engine.js`), no browser APIs |
| Computer opponent | [Stockfish 19](https://stockfishchess.org) lite, single-threaded WASM, in a Web Worker (`vendor/stockfish/`, GPL-3.0) |
| Online play | [PeerJS](https://peerjs.com) 1.5.5 — WebRTC data channel (`vendor/peerjs/`, MIT). The free PeerJS server only introduces the two browsers (it sees the room code and IP addresses); after that data flows directly, or through PeerJS's public TURN relay on strict networks |
| Rendering | CSS Grid board, inline SVG pieces, Canvas 2D for the hand skeleton and shadow |
| Sound | Web Audio API — every sound is synthesized, no audio files |
| Code | Vanilla JavaScript, native ES modules, no frameworks, no build step |
| Tests | Node.js built-in `node:test` (184 tests) |
| Hosting | GitHub Pages (static) |
| Local server | `serve.py` (Python standard library, no-cache headers) |

---

## 🚀 Run locally

```bash
git clone https://github.com/ibrohim-ML/CV_Chess.git
cd CV_Chess
python3 serve.py
```

Open **http://localhost:8000**. The camera only works on `localhost` or HTTPS, and ES modules don't load from `file://`, so always use the server. If port 8000 is busy, run `python3 serve.py 8080`.

Run the tests (Node.js 20+):

```bash
node --test tests/
```

---

## 📁 Project structure

```
CV_Chess/
├── index.html          # Page markup (start screen + game screen)
├── css/style.css       # All styles
├── js/
│   ├── engine.js       # Chess rules (pure, no browser APIs)
│   ├── ai/uci.js       # Levels and move <-> UCI conversion (pure)
│   ├── ai/computer.js  # Talks to Stockfish in a Web Worker
│   ├── net/protocol.js # Online messages, invite codes, replaying moves (pure)
│   ├── net/online.js   # PeerJS connection: rooms, handshake, ping, reconnect
│   ├── saves.js        # Unfinished games in localStorage: 1-week limit, validation
│   ├── handShadow.js   # Hand shadow painter and the computer's hand
│   ├── tracking.js     # Hand tracking: filter, pinch, hand assignment
│   ├── pieces.js       # Staunton-style SVG pieces
│   ├── sound.js        # Synthesized wooden sounds (Web Audio)
│   └── main.js         # UI, rendering, camera, warm-up — wires everything together
├── tests/              # node:test suites: engine, tracking, Stockfish/UCI, online, full game flow
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), unmodified, with its licence
├── vendor/peerjs/      # PeerJS 1.5.5 (MIT), unmodified, with its licence
├── serve.py            # Local dev server without browser caching
├── package.json        # "type": "module" and the test script — no dependencies
├── PRODUCT.md          # Who it is for and what it must do
├── DESIGN.md           # Colours, type, components and motion
└── LICENSE
```

---

## 🧠 Architecture

On every camera frame MediaPipe returns 21 hand landmarks. `tracking.js` takes the thumb–index midpoint, maps it to the board, smooths it with a One Euro filter and decides whether you are pinching (tip distance ÷ palm length: on below 0.25, off above 0.36 for two frames). `main.js` turns pinch edges into grab and drop, asks `engine.js` for legal moves, and redraws the board, shadow and status **only when something changed**, so MediaPipe — which shares the main thread — keeps its frame rate.

The engine generates pseudo-legal moves, filters out those that leave the king in check, tracks castling rights and the en passant square, and evaluates each position as ongoing, checkmate or a draw (stalemate, insufficient material, threefold repetition, 50-move rule).

---

## 🧪 Browser support

| Browser | Status |
|---------|--------|
| Chrome (desktop) | ✅ Tested |
| Edge | Expected to work (Chromium), not tested |
| Firefox, Safari | Not tested yet |

<br>

<h1 align="center">♚ CV Chess ♔</h1>
<p align="center"><em>Sensorlarsiz. Intuitiv. Shaxmat.</em></p>
<p align="center">Shaxmat taxtasini faqat qo'lingiz bilan boshqaring —<br>sichqoncha, klaviatura yoki sensor kerak emas. Faqat siz va kamera.</p>
<p align="center"><a href="https://ibrohim-ml.github.io/CV_Chess/"><strong>▶ O'ynash</strong></a></p>

---

## CV Chess

> **Figuralarni havoda chimchib o'ynaladigan, kamera bilan boshqariladigan shaxmat**

CV Chess — brauzerda ishlaydigan shaxmat o'yini. Veb-kamera **MediaPipe Hands** yordamida qo'lingizni kuzatadi: bosh va ko'rsatkich barmoq uchlari o'rtasi — kursor, chimchish — figurani ushlash, barmoqlarni ochish — qo'yish. Hammasi brauzerning o'zida ishlaydi, video qurilmangizdan chiqmaydi.

**Hoziroq o'ynang:** **https://ibrohim-ml.github.io/CV_Chess/** (Chrome, kameraga ruxsat bering).

---

## 🆕 Nimalar yangilandi

Birinchi versiya bitta HTML fayldan iborat bo'lib, unda oddiy yurishlar va sodda chimchish bor edi. Shundan beri:

**Shaxmat qoidalari**
- Ikki tomonga rokirovka: shox ostida, shox ostidan o'tib yoki shox ostiga rokirovka qilinmaydi; shoh yoki rux yurgach huquq yo'qoladi
- En passant (faqat keyingi yurishda)
- Matdan tashqari durang: pat, figura yetishmasligi, uch karra takror va 50 yurish qoidasi
- Piyodani farzin, rux, fil **yoki** otga aylantirish — kerakli figurani taxtada chimchiysiz
- "Yangi o‘yin" tugmasi

**Qo'l bilan boshqarish**
- Kursor bosh va ko'rsatkich barmoq o'rtasiga ko'chdi — chimchilaganda joyidan qimirlamaydi
- Chimchish kaft o'lchamiga nisbatan o'lchanadi — kameraga yaqin ham, uzoq ham ishlaydi
- One Euro filtri: qo'l tinch turganda titramaydi, tez harakatda kechikmaydi
- Figura barmoqlar *ochila boshlagan* joyga tushadi va yaqindagi qonuniy katakka "magnit" bilan tortiladi
- Qo'l bir lahza ko'rinmay qolsa, ushlangan figura tushib ketmaydi

**Rejimlar, ko'rinish va ovoz**
- 1 kishilik va 2 kishilik rejim (ikki qo'l, ikki kamera oynasi)
- Stockfish 19 ga qarshi o'ynash (5 daraja, rangni tanlash mumkin); kompyuter o'z "qo'li" bilan yuradi
- Do'st bilan online o'ynash: taklif havolasini yuborasiz, har kim o'z kamerasi bilan bitta rangni o'ynaydi; yurishlar va jonli qo'l skeleti soyasi ikki brauzer o'rtasida to'g'ridan-to'g'ri (WebRTC) boradi, video emas
- Yangi bosh sahifa: harakatni o'rgatadigan yong'och ramkali kamera "ko'zgusi", o'yindan oldin qisqa mashq (qo'l topildi → chimchish → qo'yib yuborish)
- Klassik musobaqa ko'rinishi: Staunton uslubidagi SVG figuralar, zarang/yong'och taxta, ramkadagi koordinatalar
- Yurish, olish, rokirovka, shox va o'yin tugashi uchun yog'och ovozlar
- Taxtada qo'lning yarim shaffof soyasi, FPS ko'rsatadigan nosozlik paneli
- Tugallanmagan partiya yo'qolmaydi: internet uzilsa, sahifa qotsa yoki yopilsa, qayta ochib **"Davom ettirish"**ni bosasiz. Oxirgi yurishdan keyin 1 hafta saqlanadi, o'yin tugashi bilan o'chadi

**Texnik tomoni**
- Kod modullarga bo'lindi (`engine`, `tracking`, `pieces`, `sound`, `ai`, `net`, `saves`, `handShadow`, `main`), 184 ta avtomatik test
- MediaPipe versiyalari qat'iy belgilangan va SRI bilan tekshiriladi
- Sahifa faqat o'zgarish bo'lganda qayta chiziladi — qo'l kuzatuvi tezligi saqlanadi
- Kamera xatolari tushunarli: ruxsat yo'q, kamera band, kamera topilmadi, xavfsiz bo'lmagan sahifa
- GitHub Pages'da joylashtirildi; kompyuterda ishlatish uchun keshsiz `serve.py`

---

## ✨ Xususiyatlar

| Yo'nalish | Nima bor |
|-----------|----------|
| ♟ Shaxmat | Qonuniy yurishlar, shox, mat, durang (pat, figura yetishmasligi, uch karra takror, 50 yurish), rokirovka, en passant, tanlab aylantirish |
| ✋ Qo'l bilan boshqarish | Barmoqlar o'rtasidagi kursor, kaftga nisbatan chimchish, One Euro silliqlash, magnitli qo'yish |
| 👥 Rejimlar | **1 kishi:** bitta qo'l ikkala tomon uchun. **2 kishi:** oq — o'ng qo'l (o'ngda turadi), qora — chap qo'l (chapda turadi); har biriga kamera oynasi va kursor |
| 🤖 Kompyuter | **1 kishi → Kompyuter:** oq, qora yoki tasodifiy rangda Stockfish 19 ga qarshi, 5 daraja; kompyuter o'z "qo'li" bilan yuradi |
| 🌐 Online | **2 kishi → Online:** do'stingizni havola bilan taklif qilasiz; har kim o'z kamerasi bilan bitta rangni o'ynaydi va do'stining yurishlari hamda qo'l soyasini ko'radi. Taslim bo'lish, qayta o'ynash (ranglar almashadi), qisqa uzilishdan keyin o'zi qayta ulanadi |
| 💾 Saqlangan partiyalar | Tugallanmagan o'yinning har yurishi shu brauzerda (`localStorage`) saqlanadi. Bir kishilik, kompyuterga qarshi, ikki kishilik va online partiyani o'sha joyidan davom ettirasiz; online'da o'sha xona qayta ochiladi, do'stingiz qaytsa bas. 1 hafta o'ynalmasa, sahifa keyingi ochilganda o'chadi |
| 🎓 O'rgatish | Bosh sahifada qo'l skeleti namunasi va 3 qadamli mashq |
| 🪵 Ko'rinish | Staunton SVG figuralar, yong'och ramkali yog'och taxta, to'rt tomonda koordinatalar |
| 🔊 Ovoz | Yurishda yog'och "tiq", olish va rokirovkada ikki zarb, shox va o'yin oxirida yumshoq ohang |
| 🔒 Maxfiylik | Video faqat brauzerda qayta ishlanadi, hech qayerga yuborilmaydi; online o'yinda faqat yurishlar va 21 nuqtali qo'l skeleti boradi |

---

## 🎮 Qanday o'ynaladi

1. Chrome'da **https://ibrohim-ml.github.io/CV_Chess/** ni oching.
2. **1** yoki **2** kishilik rejimni tanlang. 1 kishilik rejimda **Kompyuter**, o'z rangingiz va darajangizni tanlash mumkin. 2 kishilik rejimda **Bir kamerada** yoki **Online**ni tanlang: **"Do‘stni taklif qilish"**ni bosib havolani yuboring yoki do'stingiz bergan kodni yozib **"Qo‘shilish"**ni bosing.
3. **"Kamerani yoqish"** ni bosing va kameraga ruxsat bering.
4. Mashq: qo'lni ko'rsating → chimching → qo'yib yuboring. O'yin o'zi ochiladi (yoki **"O‘yinga o‘tish"** ni bosing).

| Harakat | Imo-ishora |
|---------|------------|
| Kursorni siljitish | Qo'lni siljiting — kursor bosh va ko'rsatkich barmoq uchlari o'rtasida |
| Figurani ushlash | Bosh va ko'rsatkich barmoqni chimching |
| Yurish | Chimchigan holda kerakli katakka olib boring (u yoritiladi) |
| Qo'yish | Barmoqlarni oching |
| Aylantirish figurasini tanlash | Taxtada ko'rsatilgan figurani chimching |

| Tugma | Vazifasi |
|-------|----------|
| `D` | Nosozlik paneli (FPS, chimchish nisbati, qo'l ma'lumotlari) |
| `M` | Ovozni yoqish / o'chirish |
| `S` | Qo'l soyasini yoqish / o'chirish |

**Maslahat:** yorug'lik yaxshi bo'lsin, kaft kameraga qarasin, qo'l kameradan taxminan 40–80 sm uzoqlikda bo'lsin.

---

## 🧰 Texnologiyalar

| Qatlam | Texnologiya |
|--------|-------------|
| Qo'l kuzatuvi | [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) `0.4.1675469240` + Camera Utils `0.3.1675466862`, qat'iy versiya, SRI bilan |
| Silliqlash va imo-ishora | One Euro filtri, gisterezisli kaftga nisbatan chimchish, o'yinchilarni qo'l turiga qarab ajratish |
| Shaxmat dvigateli | Toza JavaScript moduli (`js/engine.js`), brauzerga bog'liq emas |
| Kompyuter raqib | [Stockfish 19](https://stockfishchess.org) lite, bir oqimli WASM, Web Worker ichida (`vendor/stockfish/`, GPL-3.0) |
| Online o'yin | [PeerJS](https://peerjs.com) 1.5.5 — WebRTC data channel (`vendor/peerjs/`, MIT). PeerJS'ning bepul serveri faqat ikki brauzerni tanishtiradi (xona kodi va IP manzillarni ko'radi); keyin ma'lumot to'g'ridan-to'g'ri, qattiq tarmoqlarda esa PeerJS'ning ommaviy TURN serveri orqali boradi |
| Chizish | CSS Grid taxta, SVG figuralar, qo'l skeleti va soyasi uchun Canvas 2D |
| Ovoz | Web Audio API — barcha ovozlar dasturda hosil qilinadi, audio fayl yo'q |
| Kod | Sof JavaScript, brauzerning o'z ES modullari, framework va build yo'q |
| Testlar | Node.js'ning o'z `node:test` vositasi (184 ta test) |
| Xosting | GitHub Pages (statik sayt) |
| Mahalliy server | `serve.py` (Python standart kutubxonasi, keshsiz) |

---

## 🚀 Kompyuterda ishga tushirish

```bash
git clone https://github.com/ibrohim-ML/CV_Chess.git
cd CV_Chess
python3 serve.py
```

Brauzerda **http://localhost:8000** ni oching. Kamera faqat `localhost` yoki HTTPS'da ishlaydi, ES modullar esa `file://` orqali yuklanmaydi — shuning uchun doim server orqali oching. 8000-port band bo'lsa: `python3 serve.py 8080`.

Testlar (Node.js 20+):

```bash
node --test tests/
```

---

## 📁 Loyiha tuzilishi

```
CV_Chess/
├── index.html          # sahifa tuzilishi (bosh sahifa + o'yin)
├── css/style.css       # barcha stillar
├── js/
│   ├── engine.js       # shaxmat qoidalari (brauzerga bog'liq emas)
│   ├── ai/uci.js       # darajalar va yurish <-> UCI (toza funksiyalar)
│   ├── ai/computer.js  # Web Worker'dagi Stockfish bilan suhbat
│   ├── net/protocol.js # Online xabarlar, taklif kodi, yurishlarni qayta o'ynash (toza)
│   ├── net/online.js   # PeerJS ulanishi: xona, salomlashish, ping, qayta ulanish
│   ├── saves.js        # tugallanmagan partiyalar (localStorage): 1 haftalik muddat, tekshirish
│   ├── handShadow.js   # qo'l soyasi va kompyuter qo'li
│   ├── tracking.js     # qo'l kuzatuvi: filtr, chimchish, qo'llarni ajratish
│   ├── pieces.js       # Staunton uslubidagi SVG figuralar
│   ├── sound.js        # yog'och ovozlar (Web Audio)
│   └── main.js         # interfeys, chizish, kamera, mashq — hammasini bog'laydi
├── tests/              # node:test testlari: qoidalar, kuzatuv, Stockfish/UCI, online, to'liq o'yin oqimi
├── vendor/stockfish/   # Stockfish 19 lite (GPL-3.0), o'zgartirilmagan, litsenziyasi bilan
├── vendor/peerjs/      # PeerJS 1.5.5 (MIT), o'zgartirilmagan, litsenziyasi bilan
├── serve.py            # keshsiz mahalliy server
├── package.json        # "type": "module" va test buyrug'i — kutubxona yo'q
├── PRODUCT.md          # loyiha kim uchun va nima qilishi kerak
├── DESIGN.md           # ranglar, shriftlar, komponentlar, animatsiya
└── LICENSE
```

---

## 🧠 Arxitektura

Har bir kamera kadrida MediaPipe qo'lning 21 ta nuqtasini beradi. `tracking.js` bosh va ko'rsatkich barmoq uchlari o'rtasini taxtaga moslaydi, One Euro filtri bilan silliqlaydi va chimchish bor-yo'qligini aniqlaydi (uchlar masofasi ÷ kaft uzunligi: 0.25 dan kichik — yoqiladi, ikki kadr davomida 0.36 dan katta — o'chadi). `main.js` chimchishni ushlash va qo'yishga aylantiradi, qonuniy yurishlarni `engine.js` dan so'raydi va taxta, soya hamda holat satrini **faqat biror narsa o'zgarganda** qayta chizadi — shunda asosiy oqimni baham ko'radigan MediaPipe tezligini yo'qotmaydi.

Dvigatel avval barcha yurishlarni hosil qiladi, keyin shohni shox ostida qoldiradiganlarini olib tashlaydi, rokirovka huquqlari va en passant katagini kuzatadi hamda har bir pozitsiyani baholaydi: o'yin davom etmoqda, mat yoki durang (pat, figura yetishmasligi, uch karra takror, 50 yurish).

---

## 🧪 Brauzerlar

| Brauzer | Holati |
|---------|--------|
| Chrome (kompyuter) | ✅ Sinalgan |
| Edge | Ishlashi kutiladi (Chromium), sinalmagan |
| Firefox, Safari | Hali sinalmagan |
