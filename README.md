<p align="center">
  <strong>♚ CV Chess ♔</strong><br>
  <em>Touchless. Intuitive. Chess.</em>
</p>

<p align="center">
  Control the chessboard with nothing but your hand — <br>
  no mouse, no keyboard, no touchscreen. Just you and the camera.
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

```bash
# Clone the repository
git clone https://github.com/ibrohim-ML/CV_Chess.git
cd CV_Chess

# Start a local server
python -m http.server 8000
```

Open **http://localhost:8000** in your browser and click **"Kamerani yoqish"** to begin.

> **Note:** Camera access requires **localhost** or **HTTPS**. Use the local server above — do not open the file directly (`file://`).

---

## 📁 Project Structure

```
CV_Chess/
├── index.html      # All game logic, styles, and markup
├── README.md       # This file
└── .gitignore
```

Everything is in a single HTML file — no build tools, no bundlers, no frameworks.

---

## 🧠 Architecture

The game runs a `requestAnimationFrame` loop that:

1. Reads the latest hand landmarks from MediaPipe
2. Maps normalized coordinates to board-local pixel space
3. Applies a One Euro filter (low jitter when still, low lag when moving)
4. Detects pinch relative to hand size (tip distance / palm length: ON < 0.22, OFF > 0.34), so it works at any distance from the camera; release must hold for 2 frames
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

## 🖼️ Screenshots

<details>
<summary>Click to expand</summary>

— *Screenshots coming soon* —

</details>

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

```bash
# Reponi klonlash
git clone https://github.com/ibrohim-ML/CV_Chess.git
cd CV_Chess

# Mahalliy serverni ishga tushirish
python -m http.server 8000
```

Brauzerda **http://localhost:8000** ni oching va **"Kamerani yoqish"** tugmasini bosing.

> **Eslatma:** Kamera ishlashi uchun **localhost** yoki **HTTPS** kerak. Faylni to'g'ridan-to'g'ri (`file://`) ochmang.

---

## 📁 Loyiha tuzilishi

```
CV_Chess/
├── index.html      # Barcha o'yin logikasi, stillar va markup
├── README.md       # Ushbu fayl
└── .gitignore
```

Hammasi bitta HTML fayl ichida — hech qanday build tool, bundler yoki framework kerak emas.

---

## 🧠 Arxitektura

O'yin `requestAnimationFrame` orqali doimiy siklda ishlaydi:

1. MediaPipe dan oxirgi qo'l nuqtalarini oladi
2. Normalizatsiyalangan koordinatalarni taxta piksellariga moslashtiradi
3. One Euro filtri qo'llaydi (qo'l tinch turganda titramaydi, tez harakatda kechikmaydi)
4. Chimchishni qo'l o'lchamiga nisbatan aniqlaydi (uchlar masofasi / kaft uzunligi: ON < 0.22, OFF > 0.34), shuning uchun kameradan istalgan masofada ishlaydi; qo'yib yuborish 2 kadr davomida tasdiqlanadi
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

## 🖼️ Skrinshotlar

<details>
<summary>Ko'rish uchun bosing</summary>

— *Skrinshotlar tez orada* —

</details>

---

## 🧪 Brauzer qo'llab-quvvatlashi

| Brauzer | Holati |
|---------|--------|
| Chrome | ✅ To'liq qo'llab-quvvatlanadi |
| Firefox | ✅ Qo'llab-quvvatlanadi |
| Safari | ⚠️ Localhost talab qilinishi mumkin |
| Edge | ✅ Qo'llab-quvvatlanadi |

