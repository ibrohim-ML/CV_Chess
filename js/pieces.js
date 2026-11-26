// Klassik (Staunton) uslubidagi SVG figuralar. Gradientlar (#pcFillW, #pcFillB) index.html da.

// ---------- Klassik (Staunton) uslubidagi SVG figuralar ----------
// Shakllar shu loyiha uchun chizilgan; ikki qavatli taglik, yog'och rangidagi gradient.
const PIECE_BASE =
  '<path d="M12.6 37h19.8c-.2-1.5-1.1-2.5-2.6-2.9H15.2c-1.5.4-2.4 1.4-2.6 2.9z"/>' +
  '<path d="M9.8 40.6h25.4c.1-1.9-.9-3.2-2.7-3.6H12.5c-1.8.4-2.8 1.7-2.7 3.6z"/>';
const PIECE_SHAPES = {
  P: '<path d="M18.3 18.6c.4 5.2-1.6 10.2-4.3 15.5h17c-2.7-5.3-4.7-10.3-4.3-15.5z"/>' +
     "{BASE}" +
     '<ellipse cx="22.5" cy="18.4" rx="5" ry="1.5"/>' +
     '<circle cx="22.5" cy="12" r="4.9"/>',
  R: '<path d="M16 34.1l1.3-14.4h10.4l1.3 14.4z"/>' +
     "{BASE}" +
     '<path d="M15.2 19.9h14.6l-.9-2.3H16.1z"/>' +
     '<path d="M14.2 17.6v-7.2h3.5v2.8h3v-2.8h3.6v2.8h3v-2.8h3.5v7.2z"/>' +
     '<path d="M16.6 31.4h11.8" fill="none" stroke="{D}" stroke-width="0.9"/>',
  B: '<path d="M17.4 34.1c.7-4.6 1.8-7.8 3.1-10.2h4c1.3 2.4 2.4 5.6 3.1 10.2z"/>' +
     "{BASE}" +
     '<ellipse cx="22.5" cy="24" rx="4.8" ry="1.4"/>' +
     '<ellipse cx="22.5" cy="21.9" rx="3.6" ry="1.1"/>' +
     '<path d="M22.5 7.8c4.8 2.7 6.4 7.6 4.2 13.2h-8.4c-2.2-5.6-.6-10.5 4.2-13.2z"/>' +
     '<circle cx="22.5" cy="6.3" r="1.8"/>' +
     '<path d="M25 11.2l-3.6 5" fill="none" stroke="{D}" stroke-width="1.4"/>',
  N: '<path d="M31.6 34.1c.8-6.5.3-12.9-2.4-17.7-1.3-2.3-2.8-4-4.4-5l.8-4.6-2.6 2.6-1.4-2.8-1 3.8c-3.4 1.4-6.1 4.2-7.7 8-.8 1.8-1.7 3.2-2.3 4.2-.7 1.2-.2 2.8 1.2 3 1.3.2 2.3-.4 3.1-1.2 1.2-.8 2.8-1.1 4.5-1.3-.5 3.6-2.6 6.9-4.6 11z"/>' +
     "{BASE}" +
     '<ellipse cx="18.4" cy="15.6" rx="1.2" ry="0.8" fill="{D}" stroke="none"/>' +
     '<circle cx="12.3" cy="22.8" r="0.6" fill="{D}" stroke="none"/>' +
     '<path d="M27.8 15c2.2 4.4 3 10.4 2.4 16.4" fill="none" stroke="{D}" stroke-width="0.9"/>' +
     '<path d="M19.4 23.1c1.2-1.7 2.8-2.5 4.4-2.5" fill="none" stroke="{D}" stroke-width="0.9"/>',
  Q: '<path d="M16.8 34.1c.9-4.9 1.4-8.8 1.9-11.6h7.6c.5 2.8 1 6.7 1.9 11.6z"/>' +
     "{BASE}" +
     '<ellipse cx="22.5" cy="22.6" rx="5.2" ry="1.5"/>' +
     '<path d="M12.6 12.6l4.6 8.6h10.6l4.6-8.6-4.1 4.8-1-7.6-2.9 6.6-1.9-8-1.9 8-2.9-6.6-1 7.6z"/>' +
     '<ellipse cx="22.5" cy="21.2" rx="5.6" ry="1.3"/>' +
     '<circle cx="12.6" cy="11.4" r="1.6"/><circle cx="17.7" cy="8.7" r="1.6"/><circle cx="22.5" cy="7.1" r="1.6"/>' +
     '<circle cx="27.3" cy="8.7" r="1.6"/><circle cx="32.4" cy="11.4" r="1.6"/>',
  K: '<path d="M16.8 34.1c.9-4.9 1.4-8.8 1.9-11.6h7.6c.5 2.8 1 6.7 1.9 11.6z"/>' +
     "{BASE}" +
     '<ellipse cx="22.5" cy="22.6" rx="5.2" ry="1.5"/>' +
     '<path d="M16 21.4c-2.8-4.6-1.4-9 2.6-8.8 2 .1 3.2 1.4 3.9 3.2.7-1.8 1.9-3.1 3.9-3.2 4-.2 5.4 4.2 2.6 8.8z"/>' +
     '<ellipse cx="22.5" cy="21.4" rx="6.5" ry="1.4"/>' +
     '<ellipse cx="22.5" cy="12.4" rx="2.2" ry="1.3"/>' +
     '<path d="M21.4 3h2.2v2.6h2.6v2.2h-2.6v3.8h-2.2V7.8h-2.6V5.6h2.6z"/>'
};
const PIECE_COLORS = {
  w: { fill: "url(#pcFillW)", stroke: "#3b2a1a", detail: "#3b2a1a" },
  b: { fill: "url(#pcFillB)", stroke: "#000000", detail: "#d2d2d2" }
};
const PIECE_SVGS = {};
["w", "b"].forEach((color) => {
  const c = PIECE_COLORS[color];
  Object.keys(PIECE_SHAPES).forEach((type) => {
    PIECE_SVGS[color + type] =
      '<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="22.5" cy="41" rx="13" ry="1.6" fill="rgba(0,0,0,0.25)"/>' +
      '<g fill="' + c.fill + '" stroke="' + c.stroke + '" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">' +
      PIECE_SHAPES[type].split("{BASE}").join(PIECE_BASE).split("{D}").join(c.detail) +
      "</g></svg>";
  });
});

// Figura faqat o'zgarganda qayta chiziladi.
function setPiece(el, piece) {
  const key = piece || "";
  if (el.dataset.p === key) return;
  el.dataset.p = key;
  el.innerHTML = piece ? PIECE_SVGS[piece] : "";
}

export { PIECE_SVGS, setPiece };
