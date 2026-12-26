# Stockfish 19 (lite, bir oqimli)

CV Chess'dagi "Kompyuter" raqibi shu dvijokda ishlaydi. Fayllar o'zgartirilmagan.

- Manba: https://github.com/nmrugg/stockfish.js (npm: `stockfish@19.0.1`, `bin/` papkasi)
- Stockfish: https://stockfishchess.org — litsenziya GPL-3.0 (`Copying.txt`)
- Ishlash usuli: `js/ai/computer.js` uni alohida Web Worker sifatida yuklaydi va UCI matn protokoli orqali gaplashadi. `.wasm` avval sahifada yuklanadi (xato darhol ko'rinishi uchun) va Worker'ga blob manzili bilan `#` orqali beriladi.

| Fayl | sha256 |
|---|---|
| stockfish-19-lite-single.js | ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a |
| stockfish-19-lite-single.wasm | ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de |
| Copying.txt | 0b383d5a63da644f628d99c33976ea6487ed89aaa59f0b3257992deac1171e6b |

Yangilash: shu uch faylni npm paketining yangi versiyasidan oling, unpkg va npm registry (`registry.npmjs.org` tarball) bilan sha256 ni solishtiring,
`js/ai/computer.js` dagi `ENGINE_URL` ni yangilang.
