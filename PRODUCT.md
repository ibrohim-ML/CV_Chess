# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Casual players** — friends, family and chess fans who open the game out of curiosity and want to make a move with their hand within the first minute.
- **Schools and learning centres** — teachers showing what AI / computer vision can do, live, in front of a class.
- **Employers and reviewers** — people looking at the project as a portfolio piece of the author's computer-vision and front-end skill.

## Product Purpose
CV Chess lets you play a full game of chess with no mouse, keyboard or touch: a webcam tracks your hand, the midpoint between thumb and index finger is the cursor, a pinch grabs a piece, releasing the pinch drops it. Success means a first-time visitor understands the gesture and makes a legal move by hand within about a minute.

## Positioning
The hand-in-the-air control is the product. Chess sites are everywhere; playing by pinching pieces in mid-air in front of a webcam, entirely in the browser, is the part a neighbouring product does not offer.

## Operating Context
- Runs in a desktop/laptop browser (tested in Chrome on a MacBook) served from `localhost` or HTTPS — the camera API requires a secure context.
- One-person mode: one hand plays both sides. Two-person mode: two people stand in front of one camera; White uses the right hand and stands on the right, Black uses the left hand and stands on the left.
- Hotkeys during play: `D` debug panel, `M` sound, `S` hand shadow.

## Capabilities and Constraints
- Full chess rules: legal moves, check, checkmate, stalemate, insufficient-material draw, castling, en passant, promotion with piece choice.
- Hand tracking: MediaPipe Hands (pinned CDN versions with SRI), One Euro filter, palm-relative pinch, magnetic drop.
- Camera frames never leave the device; all processing is in the browser.
- MediaPipe inference shares the main thread / GPU with the page: anything rendered per frame during play must stay light, or tracking gets laggy (the user felt this directly).
- No build step: static HTML, CSS and native ES modules; no external fonts or image assets so far.
- Not decided yet: public hosting (nothing deployed; the GitHub repo `ibrohim-ML/CV_Chess` is only updated when the author says so), play vs computer, online play, other languages.

## Brand Commitments
- Name: **CV Chess**, with the Uzbek descriptor "Qo‘l bilan boshqariladigan shaxmat".
- Interface language: Uzbek (Latin script) only, for now.
- In-game look the author approved: classic tournament chess — walnut frame with coordinates on all four sides, maple/walnut squares, Staunton-style pieces, wooden "tock" sounds.

## Evidence on Hand
- A working game and its tests (`tests/`, 33 passing).
- No screenshots, demo video, testimonials, user counts or press exist; do not invent any.

## Product Principles
1. The first minute decides everything: make the gesture obvious before asking for the camera.
2. Feel over features: smooth, precise tracking beats extra visual effects during play.
3. Trust the camera request: say plainly that video stays on the device.
4. Classic chess, novel control: the board stays traditional; the novelty is the hand.
