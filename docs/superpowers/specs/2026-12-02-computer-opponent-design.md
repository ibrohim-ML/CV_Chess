# Kompyuterga qarshi o'yin (Stockfish) — dizayn

Sana: 2026-12-02 · Holat: tasdiqlangan · Bosqich: 1 (2-bosqich — [online o'yin](2026-12-02-online-play-design.md))

## Maqsad

"Bir kishi" rejimida o'yinchi qo'li bilan bitta rangni o'ynaydi, ikkinchi rangni brauzerning ichida
ishlaydigan Stockfish dvijogi o'ynaydi. Internet ham, AI xizmati ham kerak emas. Kompyuter yurishi
taxta ustida "kompyuter qo'li" animatsiyasi bilan ko'rsatiladi.

Muvaffaqiyat mezonlari:
- 5 darajadan birini va rangni (Oq / Qora / Tasodifiy) tanlab, kompyuterga qarshi to'liq o'yin o'ynash mumkin.
- Kompyuter o'ylayotganda va qo'li harakatlanayotganda D-paneldagi "Qo'l modeli fps" sezilarli tushmaydi
  (hozirgi qiymatdan 10% dan ko'p emas).
- Hamma mavjud testlar o'tadi, yangi modullar uchun testlar qo'shiladi.

## Doiradan tashqari

Yurishni bekor qilish, maslahat (hint), tahlil, soat, durang taklifi, o'z dvijogimiz.

## Tuzilish

| Fayl | Vazifasi | Bog'liqligi |
|---|---|---|
| `vendor/stockfish/stockfish-19-lite-single.js` + `.wasm` | Stockfish 19 lite, bir oqimli. O'zi Web Worker sifatida ishlaydi | — |
| `vendor/stockfish/Copying.txt`, `vendor/stockfish/README.md` | GPL-3.0 matni, versiya va manba havolasi (github.com/nmrugg/stockfish.js) | — |
| `js/ai/uci.js` | Toza funksiyalar: yurish ↔ UCI satri (`e2e4`, `e7e8q`), daraja → UCI sozlamalari, `bestmove` qatorini o'qish | `engine.js` |
| `js/ai/computer.js` | Stockfish Worker'ini yuklaydi, UCI bilan gaplashadi, `requestMove(moves, level) → Promise<uci>` beradi, eskirgan so'rovlarni bekor qiladi | `uci.js` |
| `js/otherHand.js` | "Boshqa qo'l" chizgichi: berilgan landmarklar + taxtadagi nuqta bo'yicha qo'l soyasini boshqa rangda chizadi; kompyuter qo'li animatsiyasi shu yerda | — |
| `js/main.js` | Faqat ulanish: rejim sozlamalari, navbat kompyuterga kelganda so'rov, javob kelganda animatsiya → `commitMove` | yuqoridagilar |

`main.js` hozir ~1030 qator; yangi mantiq alohida modullarda bo'ladi, `main.js` ga faqat ulanish kodi qo'shiladi.

### Yurishlar tarixi

`state.moves` — o'yindagi barcha yurishlar UCI satrlari ro'yxati. `commitMove` har yurishda unga qo'shadi,
`resetGame` tozalaydi. Stockfish'ga pozitsiya `position startpos moves e2e4 e7e5 …` ko'rinishida beriladi —
FEN kerak emas, Stockfish takrorlanishlarni ham o'zi ko'radi. Shu ro'yxat 2-bosqichda online sinxronlash uchun ham ishlatiladi.

### Darajalar

| Daraja | `Skill Level` | `go movetime` |
|---|---|---|
| 1 | 0 | 100 ms |
| 2 | 5 | 200 ms |
| 3 | 10 | 400 ms |
| 4 | 15 | 700 ms |
| 5 | 20 | 1000 ms |

Boshqa sozlamalar: `Hash 16`, `Threads` o'zgartirilmaydi (bir oqimli versiya). Daraja jadvali `uci.js` da bitta konstanta.

## Ekran va boshqaruv

**Boshlang'ich ekran.** "Bir kishi" kartasi tanlanganda ostida qo'shimcha tanlovlar ochiladi:
- **Raqib:** "O'zim" (ikkala tomon uchun, hozirgi xatti-harakat) · "Kompyuter".
- Kompyuter tanlansa: **Rang** (Oq · Qora · Tasodifiy) va **Daraja** (1–5, standart: 2).
Tanlovlar `localStorage` da eslab qolinadi.

**Taxtani aylantirish.** `state.orientation` ("w" | "b") — pastda turgan rang. Qora o'ynalganda taxta,
ramkadagi harf/raqamlar, kursor → katak hisobi (`cursorToSquare`), tanlov katakchalari va soya ko'rinishi
aylantiriladi. Ichki `board[row][col]` o'zgarmaydi — faqat ko'rsatish va kursor xaritasi. 2-bosqich ham shundan foydalanadi.

**O'yin paytida.**
- Yuqori panelda: "Kompyuter · 3-daraja". Kompyuter navbatida holat qatorida "Kompyuter o'ylayapti…".
- Kompyuter navbatida o'yinchi donani ushlay olmaydi; kursor `inactive` ko'rinishida.
- Yuqori paneldagi rejim almashtirgichida uchinchi tugma: "Kompyuter".
- "Yangi o'yin" — o'sha sozlamalar bilan qayta boshlaydi (Tasodifiy bo'lsa rang qayta tanlanadi).
- Qora tanlansa, Stockfish birinchi yuradi.

## Kompyuter qo'li animatsiyasi

`otherHand.js` qo'l soyasini mavjud `drawHandShadows` uslubida chizadi, lekin sovuq kulrang-ko'k tusda.
Qo'l holati — ikkita yozib olingan landmark to'plami ("ochiq chimchi" va "yopiq chimchi"), ular orasida
interpolyatsiya qilinadi. Qo'l raqib tomonidan keladi, shuning uchun 180° aylantirib chiziladi.

Ketma-ketlik (~1.3 s, hammasi easing bilan):
1. Taxtaning raqib tomoni chetidan donaning katagiga kiradi (~350 ms).
2. Chimchilaydi (~150 ms), `sfx.grab()`.
3. Donani ko'tarib maqsad katakka olib boradi (~500 ms). Dona mavjud `#dragPiece` elementida qo'l bilan birga yuradi.
4. Qo'yib yuboradi → `commitMove` (oddiy ovozlar, shoh/mat tekshiruvi).
5. Chetga qaytib chiqib ketadi (~300 ms).

Rokirovkada qo'l shohni suradi, rux CSS `transform` bilan o'zi sirpanadi. Promotion'da Stockfish tanlagan
figura qo'yiladi (tanlov menyusi ochilmaydi). Qo'l soyasi o'chirilgan bo'lsa (S) ham kompyuter qo'li
ko'rsatiladi — u kompyuter yurishining yagona ko'rsatkichi.

Unumdorlik: animatsiya kadrlari faqat shu ~1.3 s davomida `requestAnimationFrame` orqali chiziladi; undan
keyin "faqat o'zgarganda chizish" tartibi tiklanadi. Dona harakati faqat `transform`.

## Holatlar va xatolar

- **Eskirgan javob:** har so'rovga `requestId` beriladi; "Yangi o'yin" yoki rejim almashganda `stop` yuboriladi
  va eski `bestmove` e'tiborsiz qoldiriladi. Animatsiya ham to'xtatiladi.
- **Dvijok yuklanmadi** (eski brauzer, `file://` orqali ochilgan, `.wasm` topilmadi): holat qatorida
  "Kompyuter dvijogini yuklab bo'lmadi" xabari, o'yin "O'zim" raqib rejimiga qaytadi.
- **Dvijok javob bermadi** (10 s): bir marta Worker qayta yaratiladi va so'rov takrorlanadi; yana bo'lmasa — yuqoridagi xabar.
- **Noto'g'ri `bestmove`** (qonuniy yurishlar ichida yo'q): yurish qilinmaydi, xato D-panelga yoziladi, xabar chiqadi.
- **O'yin tugagan** bo'lsa so'rov yuborilmaydi; `bestmove (none)` ham shunday qabul qilinadi.
- Dvijok faqat kompyuter rejimi birinchi marta tanlanganda yuklanadi (bosh sahifani sekinlashtirmaydi).

## Litsenziya

Stockfish — GPL-3.0. U alohida dastur sifatida (Worker, UCI matn protokoli) ishlaydi; `vendor/stockfish/`
ichida litsenziya matni va manba havolasi turadi, README'da qayd qilinadi. Loyihaning o'z kodi MIT bo'lib qoladi.

## Testlar

- `tests/uci.test.js`: yurish ↔ UCI (oddiy, urish, rokirovka, en passant, 4 xil promotion); noqonuniy UCI rad etiladi;
  `bestmove` qatorini o'qish (`ponder` bilan/siz, `(none)`); daraja jadvali.
- `tests/computer.test.js`: soxta Worker bilan — `uci`/`isready`/`position`/`go` buyruqlar tartibi, eskirgan javobni
  tashlash, vaqt tugashi va qayta urinish.
- `tests/game.test.js` ga: kompyuter rejimida o'yinchi yurgach so'rov ketadi; kompyuter navbatida ushlash ishlamaydi;
  qora tanlanganda taxta aylanadi va kursor xaritasi to'g'ri; `state.moves` to'g'ri yig'iladi.
- Qo'lda tekshiruv: haqiqiy kamera bilan har darajada bir necha yurish, D-panelda fps kuzatiladi.
