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
</p>

<br>

---

# CV Chess

> **Camera-controlled chess game using real-time hand tracking**

CV Chess is a browser-based chess game that uses **MediaPipe Hands** to track your fingers in real time. Point at pieces, pinch to grab, release to move — all without touching a thing.

---

## ✨ Features

- **Hand tracking** — the cursor sits between your thumb and index fingertips; pinch them together to grab
- **Full chess rules** — legal moves, check, checkmate, stalemate, castling, en passant, and pawn promotion with piece choice
- **Real-time feedback** — on-screen cursor, debug panel, and status indicators
- **Smooth cursor** — adaptive smoothing for natural hand movement
- **Responsive** — works on desktop and tablet browsers
- **No build step** — pure HTML, CSS, and JavaScript; MediaPipe is loaded from a CDN (internet required)
- **New game** — restart at any time with the "Yangi o‘yin" button
- **1 or 2 players** — choose on the start screen or switch in the top bar. In 2-player mode White uses the right hand (stands on the right), Black the left hand (stands on the left); each player gets their own camera window
- **Wooden sound feedback** — a synthesized wood-on-wood "tock" when a piece is placed, a double knock for captures and castling, soft wooden notes for check and game end (toggle with `M`)
- **Hand shadow** — a translucent skeleton of your hand follows the cursor on the board
- **Magnetic drop** — the piece lands where your fingers started to open, and snaps to a nearby legal square if released on its edge
- **Classic tournament look** — Staunton-style SVG pieces (same on every OS), wooden board with a walnut frame, coordinates on the frame on all four sides
- **Focus layout** — board fits the screen; debug panel hidden, toggle with `D`

---

## 🎮 How It Works

| Action | Gesture |
|--------|---------|
| Move cursor | Move your hand (cursor is between thumb and index tips) |
| Grab a piece | Pinch (bring thumb and index together) |
| Release / move | Open your hand |
| Choose promotion piece | Pinch the piece shown on the board |

The camera feed is processed entirely in the browser via **MediaPipe**. Your hand landmarks are mapped to board coordinates, and a hysteresis-based pinch detector ensures stable grab/release transitions.

---

## 🧰 Tech Stack

| Layer | Technology |
|-------|-----------|
| Hand tracking | [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) |
| Rendering | CSS Grid (board) + HTML5 Canvas (hand overlay) |
| Camera | MediaPipe Camera Utils |
| Logic | Vanilla JavaScript (ES6) |

---

## 🚀 Getting Started

**Play online:** open **https://ibrohim-ml.github.io/CV_Chess/** in Chrome, allow the camera, and play — nothing to install.

To run it on your own computer:

```bash
# Clone the repository
git clone https://github.com/ibrohim-ML/CV_Chess.git
cd CV_Chess

# Start a local server
python3 serve.py
```

Open **http://localhost:8000** in your browser and click **"Kamerani yoqish"** to begin.

> **Note:** Camera access requires **localhost** or **HTTPS**. Use the local server above — do not open the file directly (`file://`).

---

## 📁 Project Structure

```
CV_Chess/
├── index.html          # Page markup only
├── css/style.css       # All styles
├── js/
│   ├── engine.js       # Chess rules (pure, no browser APIs)
│   ├── tracking.js     # Hand tracking: filter, pinch, hand assignment
│   ├── pieces.js       # Staunton-style SVG pieces
│   ├── sound.js        # Synthesized wooden sounds (Web Audio)
│   └── main.js         # UI, rendering, camera — wires everything together
├── tests/              # node:test suites (engine, tracking, full game flow)
├── package.json        # only "type": "module" and the test script — no dependencies
└── README.md
```

Native ES modules (`<script type="module">`) — no build tools, no bundlers, no frameworks, nothing to install.
Modules don't load over `file://`, so always open the game through the local server.

Run the tests (Node 20+):

```bash
node --test tests/
```

---

## 🧠 Architecture

The game runs a `requestAnimationFrame` loop that:

1. Reads the latest hand landmarks from MediaPipe
2. Maps normalized coordinates to board-local pixel space
3. Applies a One Euro filter (low jitter when still, low lag when moving)
4. Detects pinch relative to hand size (tip distance / palm length: ON < 0.25, OFF > 0.36), so it works at any distance from the camera; release must hold for 2 frames
5. Computes legal moves using a full chess engine (pseudo-legal → king-safe filter)
6. Renders the board, cursor, drag ghost, and UI overlays

The chess engine includes:

- All piece movement logic (pawn, knight, bishop, rook, queen, king)
- Sliding-piece ray casting with early termination
- Check detection via attacker square scanning
- Legal move filtering (cannot move into check)
- Castling (with "not through check" rules) and en passant
- Checkmate, stalemate, and insufficient-material draw detection
- Pawn promotion to queen, rook, bishop, or knight

---

## 🧪 Browser Support

| Browser | Status |
|---------|--------|
| Chrome | ✅ Fully supported |
| Firefox | ✅ Supported |
| Safari | ⚠️ May require localhost |
| Edge | ✅ Supported |

<br>

<h1 align="center">♚ CV Chess ♔</h1>
<p align="center"><em>Sensorlarsiz. Intuitiv. Shaxmat.</em></p>
<p align="center">Shaxmat taxtasini faqat qo'lingiz bilan boshqaring —<br>sichqoncha, klaviatura yoki sensor kerak emas. Faqat siz va kamera.</p>

---

## CV Chess

> **Real vaqt rejimida qo'l tracking orqali boshqariladigan veb-shaxmat**

CV Chess — bu **MediaPipe Hands** yordamida barmoqlaringizni real vaqtda kuzatib, shaxmat o'ynash imkonini beruvchi brauzer ilovasi. Barmoq bilan ko'rsatasiz, chimchib ushlaysiz, qo'yib yuborib yurish qilasiz — hech narsaga tegmasdan.

---

## ✨ Xususiyatlar

- **Qo'l tracking** — kursor bosh va ko'rsatkich barmoq uchlari o'rtasida turadi; ularni chimchib ushlaysiz
- **To'liq shaxmat qoidalari** — qonuniy yurishlar, shox, shox-mat, pat, rokirovka, en passant va piyodani tanlangan figuraga aylantirish
- **Real vaqt rejimi** — ekrandagi kursor, debug paneli va holat ko'rsatkichlari
- **Silliq kursor** — moslashuvchan tekislash tabiiy harakat uchun
- **Responsiv** — desktop va planshet brauzerlarida ishlaydi
- **Build kerak emas** — sof HTML, CSS va JavaScript; MediaPipe CDN dan yuklanadi (internet kerak)
- **Yangi o'yin** — "Yangi o‘yin" tugmasi bilan istalgan payt qaytadan boshlash
- **1 yoki 2 kishi** — boshlang'ich ekranda tanlanadi yoki yuqori paneldan almashtiriladi. 2 kishilik rejimda oq — o'ng qo'l (o'ngda turadi), qora — chap qo'l (chapda turadi); har bir o'yinchiga alohida kamera oynasi
- **Yog'och ovozlar** — dona taxtaga qo'yilganda yog'ochning "tiq" ovozi, olish va rokirovkada ikki marta urilish, shoh va o'yin tugashida yumshoq yog'och ohanglar (`M` — yoqish/o'chirish)
- **Qo'l soyasi** — taxta ustida kursor bilan birga qo'lingizning yarim shaffof skeleti harakatlanadi
- **Magnitli qo'yish** — figura barmoqlar ochila boshlagan joyga tushadi, katak chetida qo'yilsa yaqindagi qonuniy katakka tortiladi
- **Klassik musobaqa ko'rinishi** — Staunton uslubidagi SVG figuralar (har qanday tizimda bir xil), yong'oq ramkali yog'och taxta, harf va raqamlar ramkada, to'rt tomonda
- **Fokus ko'rinishi** — taxta ekranga sig'adi; nosozlik paneli yashirin, `D` bilan ochiladi

---

## 🎮 Qanday ishlaydi

| Harakat | Imo-ishora |
|---------|------------|
| Kursorni harakatlantirish | Qo'lni siljitish (kursor bosh va ko'rsatkich barmoq uchlari o'rtasida) |
| Figurani ushlash | Chimchish (bosh va ko'rsatkich barmoqni birlashtirish) |
| Qo'yib yuborish / yurish | Qo'lni ochish |
| Piyoda aylanadigan figurani tanlash | Taxtada ko'rsatilgan figurani chimchish |

Kamera tasviri to'liq brauzer ichida **MediaPipe** orqali qayta ishlanadi. Qo'l nuqtalari taxta koordinatalariga moslashtiriladi va maxsus detektor barqaror ushlash/qo'yib yuborishni ta'minlaydi.

---

## 🧰 Texnologiyalar

| Qatlam | Texnologiya |
|--------|-------------|
| Qo'l tracking | [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) |
| Chizish | CSS Grid (taxta) + HTML5 Canvas (qo'l skeleti) |
| Kamera | MediaPipe Camera Utils |
| Logika | Sof JavaScript (ES6) |

---

## 🚀 Ishga tushirish

**Onlayn o'ynash:** Chrome'da **https://ibrohim-ml.github.io/CV_Chess/** ni oching, kameraga ruxsat bering va o'ynang — hech narsa o'rnatish shart emas.

O'z kompyuteringizda ishga tushirish:

```bash
# Reponi klonlash
git clone https://github.com/ibrohim-ML/CV_Chess.git
cd CV_Chess

# Mahalliy serverni ishga tushirish
python3 serve.py
```

Brauzerda **http://localhost:8000** ni oching va **"Kamerani yoqish"** tugmasini bosing.

> **Eslatma:** Kamera ishlashi uchun **localhost** yoki **HTTPS** kerak. Faylni to'g'ridan-to'g'ri (`file://`) ochmang.

---

## 📁 Loyiha tuzilishi

```
CV_Chess/
├── index.html          # faqat sahifa tuzilishi
├── css/style.css       # barcha stillar
├── js/
│   ├── engine.js       # shaxmat qoidalari (brauzerga bog'liq emas)
│   ├── tracking.js     # qo'l kuzatuvi: filtr, chimchish, qo'llarni ajratish
│   ├── pieces.js       # Staunton uslubidagi SVG figuralar
│   ├── sound.js        # yog'och ovozlar (Web Audio)
│   └── main.js         # interfeys, chizish, kamera — hammasini bog'laydi
├── tests/              # node:test testlari (qoidalar, kuzatuv, to'liq o'yin oqimi)
├── package.json        # faqat "type": "module" va test buyrug'i — kutubxona yo'q
└── README.md
```

Brauzerning o'z modullari (`<script type="module">`) ishlatiladi — build tool, bundler, framework yoki o'rnatiladigan narsa yo'q.
Modullar `file://` orqali ochilmaydi, shuning uchun o'yinni doim mahalliy server orqali oching.

Testlarni ishga tushirish (Node 20+):

```bash
node --test tests/
```

---

## 🧠 Arxitektura

O'yin `requestAnimationFrame` orqali doimiy siklda ishlaydi:

1. MediaPipe dan oxirgi qo'l nuqtalarini oladi
2. Normalizatsiyalangan koordinatalarni taxta piksellariga moslashtiradi
3. One Euro filtri qo'llaydi (qo'l tinch turganda titramaydi, tez harakatda kechikmaydi)
4. Chimchishni qo'l o'lchamiga nisbatan aniqlaydi (uchlar masofasi / kaft uzunligi: ON < 0.25, OFF > 0.36), shuning uchun kameradan istalgan masofada ishlaydi; qo'yib yuborish 2 kadr davomida tasdiqlanadi
5. To'liq shaxmat dvigateli orqali qonuniy yurishlarni hisoblaydi
6. Taxta, kursor, sudrab olib yurish va UI elementlarini chizadi

Shaxmat dvigateli quyidagilarni o'z ichiga oladi:

- Barcha figuralar yurish mantig'i (piyoda, ot, fil, rux, farzin, shoh)
- Sliding figuralar uchun nur otish
- Shoxni aniqlash
- Qonuniy yurishlarni filtrlash (shox ostida qoladigan yurishlarni bloklash)
- Rokirovka (shox ostidan o'tmaslik qoidasi bilan) va en passant
- Shox-mat, pat va figura yetishmasligi sababli durangni aniqlash
- Piyodani farzin, rux, fil yoki otga aylantirish

---

## 🧪 Brauzer qo'llab-quvvatlashi

| Brauzer | Holati |
|---------|--------|
| Chrome | ✅ To'liq qo'llab-quvvatlanadi |
| Firefox | ✅ Qo'llab-quvvatlanadi |
| Safari | ⚠️ Localhost talab qilinishi mumkin |
| Edge | ✅ Qo'llab-quvvatlanadi |

