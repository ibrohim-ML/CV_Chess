# Online o'yin (do'st bilan masofadan) — dizayn

Sana: 2026-12-02 · Holat: tasdiqlangan · Bosqich: 2 ([kompyuter rejimi](2026-12-02-computer-opponent-design.md) dan keyin)

## Maqsad

"Ikki kishi" rejimida ikki variant bo'ladi: **Bir kamerada** (hozirgi xatti-harakat) va **Online**.
Online'da o'yinchi havola orqali do'stini taklif qiladi; har kim o'z kompyuterida, o'z kamerasi va bitta
qo'li bilan o'z rangini o'ynaydi. Do'stning yurishlari va jonli qo'l soyasi taxtada ko'rinadi. Video yuborilmaydi.

Muvaffaqiyat mezonlari:
- Ikki brauzer (turli tarmoqlarda) havola orqali ulanib, to'liq o'yinni oxirigacha o'ynay oladi.
- Do'stning yurishi < 1 s ichida, qo'l soyasi sezilarli kechikishsiz ko'rinadi.
- Qisqa uzilishdan (≤ 30 s) keyin o'yin o'sha holatdan davom etadi.

## Doiradan tashqari

Video/ovoz, chat, akkauntlar, reyting, tomoshabinlar, o'z TURN serverimiz, soat.

## Ulanish

PeerJS (MIT) — WebRTC data channel. PeerJS'ning bepul ommaviy brokeri faqat ikki brauzerni tanishtiradi,
undan keyin ma'lumot to'g'ridan-to'g'ri boradi. PeerJS 1.5.5 standart sozlamasida Google STUN va PeerJS'ning
ommaviy TURN serverlari (`eu-0/us-0.turn.peerjs.com`) bor; shunga qaramay ba'zi qattiq tarmoqlarda ulanish
o'rnatilmasligi mumkin — bu ochiq aytiladi.

Kutubxona `vendor/peerjs/peerjs.min.js` da lokal saqlanadi (versiya qat'iy, README'da qayd).

## Tuzilish

| Fayl | Vazifasi | Bog'liqligi |
|---|---|---|
| `vendor/peerjs/` | PeerJS kutubxonasi va litsenziyasi | — |
| `js/net/protocol.js` | Toza funksiyalar: xabar yaratish, tekshirish (shakl, versiya, qonuniylik), qo'l ma'lumotini siqish/ochish, yurishlar ro'yxatini qayta o'ynash | `engine.js`, `ai/uci.js` |
| `js/net/online.js` | PeerJS ulanishi: xona yaratish/qo'shilish, xabar yuborish/qabul, uzilish va qayta ulanish | `protocol.js` |
| `js/handShadow.js` | 1-bosqichdagi chizgich; do'st qo'lini ham chizadi | — |
| `js/main.js` | Faqat ulanish: online sozlamalar, kelgan yurishni qo'llash, o'z yurish/qo'lini yuborish | yuqoridagilar |

1-bosqichdan qayta ishlatiladi: `state.moves` (UCI ro'yxati), `state.orientation` (taxtani aylantirish), `handShadow.js`.

## Taklif qilish oqimi

1. "Ikki kishi" → "Online" → rang (Oq · Qora · Tasodifiy) → **"Do'stni taklif qilish"**.
2. Xona kodi yaratiladi: 6 belgili, chalkash harflarsiz (masalan `K7Q2XM`), PeerJS id: `cvchess-K7Q2XM`.
   Havola: `https://ibrohim-ml.github.io/CV_Chess/?join=K7Q2XM` (lokal ishlaganda — joriy manzil asosida).
   "Nusxalash" tugmasi va (qo'llab-quvvatlansa) `navigator.share` orqali "Ulashish".
3. Taklif qiluvchi ekranida: "Do'stingiz kutilmoqda…" + kod + bekor qilish tugmasi.
4. Do'st havolani ochadi → bosh sahifada "Sizni o'yinga taklif qilishdi (K7Q2XM)" kartasi, rejim avtomatik "Online".
   Kamerani yoqqach ulanadi. Kodni qo'lda kiritish maydoni ham bor.
5. Salomlashish → taklif qiluvchi `start` yuboradi (kim qaysi rangda) → ikkala tomonda o'yin boshlanadi.
   Qora tomonda taxta aylantiriladi.

## O'yin paytida

- Har o'yinchi bitta qo'l bilan (bir kishilik kuzatuv) faqat o'z rangini o'ynaydi; raqib navbatida ushlash ishlamaydi.
- Yuqori panelda: "Online · do'st bilan" va ulanish holati nuqtasi (yashil / sariq "qayta ulanmoqda" / qizil).
- Do'stning qo'l soyasi taxtada boshqa tusda chiziladi. Do'st qarama-qarshi tomonda o'tirgani uchun
  uning nuqtalari taxta koordinatalarida yuboriladi va mahalliy ko'rinishga o'giriladi; qo'l 180° aylantirib chiziladi.
- "Yangi o'yin" → "Taslim bo'lish" / "Qayta o'ynash" (qayta o'ynashga ikkala tomon rozi bo'lishi kerak; ranglar almashadi).

## Protokol

Har xabar JSON: `{ v: 1, t: "<tur>", ... }`. Turlar:

| `t` | Maydonlar | Kim yuboradi |
|---|---|---|
| `hello` | `app: "cvchess"`, `v` | ikkalasi, ulanganda |
| `start` | `hostColor`, `moves` (UCI ro'yxati) | taklif qiluvchi |
| `move` | `uci`, `ply` (shu yurishdan keyingi yurishlar soni) | yurgan tomon |
| `hand` | `x`, `y` (taxtadagi 0..1, oq tomondan), `lm` (21×2, 0..255 ga siqilgan) yoki `null` | ikkalasi, ≤ 15 marta/s, faqat o'zgarganda |
| `resign` | — | ikkalasi |
| `rematch` | `accept?` | ikkalasi |
| `sync` | `moves` | taklif qiluvchi, qayta ulanganda |
| `ping` / `pong` | `ts` | ikkalasi, har 5 s |

Kelgan har bir xabar ishonchsiz ma'lumot sifatida tekshiriladi: noma'lum tur, noto'g'ri shakl, chegaradan
tashqari son, 8 KB dan katta xabar — tashlanadi. `move` faqat raqib navbatida, `ply` kutilgan qiymatga teng va
yurish qonuniy (`engine.js` bo'yicha) bo'lsa qo'llanadi; aks holda tashlanib, `sync` so'raladi.

## Uzilish va xatolar

- **Uzilish:** sariq holat, "Do'stingiz uzildi — kutilmoqda…". 30 s davomida qayta ulanishga urinadi
  (taklif qiluvchi xonani ochiq ushlab turadi, ikkinchi tomon qayta ulanadi). Qayta ulanganda `sync` —
  ikkinchi tomon yurishlar ro'yxatini `protocol.js` orqali qayta o'ynab holatni tiklaydi.
- 30 s dan keyin: "Aloqa uzildi" oynasi — "Qayta urinish" yoki "Bosh sahifaga".
- **Ulanib bo'lmadi** (broker javob bermadi, xona topilmadi, NAT): tushunarli xabar + "Bir kamerada o'ynash" taklifi.
- **Xona band** (uchinchi odam qo'shilmoqchi): rad etiladi, "Bu o'yin allaqachon boshlangan".
- **Versiya mos emas** (`v` farq qiladi): "Do'stingiz saytning boshqa versiyasida — sahifani yangilang".
- Kamera yoki qo'l topilmasa ham ulanish saqlanadi; `hand` `null` yuboriladi.

## Maxfiylik

Video va rasm yuborilmaydi — faqat yurishlar va 21 nuqtali qo'l skeleti. Bosh sahifadagi "Video qurilmangizdan
chiqmaydi" va'dasi to'g'ri qoladi; online rejimda qo'shimcha izoh: "Do'stingizga faqat yurishlar va qo'l
skeleti boradi". Xona kodi tasodifiy, ulanish WebRTC orqali shifrlangan.

## Testlar

- `tests/protocol.test.js`: har xabar turini yaratish/tekshirish; buzuq va katta xabarlar rad etiladi; noqonuniy yoki
  navbatdan tashqari `move` rad etiladi; `ply` nomuvofiqligi `sync` talab qiladi; qo'l siqish/ochish va
  taxta aylanishida koordinatalar o'girilishi; yurishlar ro'yxatini qayta o'ynash (rokirovka, en passant, promotion bilan).
- `tests/online.test.js`: ikkita soxta ulanish (bir-biriga bog'langan) bilan to'liq o'yin; uzilish → qayta ulanish → `sync`;
  qayta o'ynash kelishuvi; taslim bo'lish.
- Qo'lda tekshiruv: ikki qurilma (masalan, kompyuter + telefon mobil internetda) orqali haqiqiy o'yin.

## Amalga oshirishda aniqlangan o'zgarishlar

Reja: [2026-12-02-online-play.md](../plans/2026-12-02-online-play.md) — "Spec'dan farqlar" jadvali va oxiridagi tuzatishlar.
Qisqasi: `hello.token` (tab bo'yicha saqlanadi — sahifa yangilansa ham o'sha mehmon), `start.game` va `start.resigned`,
`hand.g`, `full` turi; `rematch` maydonsiz; `sync` ikki tomonlama; qayta ulanganda `start`; "Aloqa uzildi" oynasida
"Bir kamerada o'ynash"; taslim bo'lish ikki bosishda.
