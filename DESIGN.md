# Design

The visual world of CV Chess: a classic tournament chess set on a warm table — walnut and maple wood, Staunton pieces, ink on cream. Everything the visitor touches is made of that set; the only "screen" element is the dark camera glass inside a walnut frame.

## Surfaces
- **Start screen** (`#startScreen`, "Ko'zgu"): a walnut-framed 4:3 mirror with the MediaPipe hand skeleton as the guide, three numbered steps, and the primary button set into the frame's bottom rail; wordmark, mode tiles and the privacy line beside it. After the camera turns on, the mirror goes live and the steps tick (hand found → pinch → release) before the game opens.
- **Game screen**: top bar, the board in a walnut frame with coordinates on all four sides, camera panels in two-player mode.

## Colour
| Role | Value | Use |
|---|---|---|
| Ground | `#f4efe5` → `#e9e1d4` radial | page background |
| Ink | `#1c1712` | wordmark, body text |
| Ink muted | `#5a4632` / `#3d3025` | descriptor, secondary copy (≥ 4.5:1 on ground) |
| Walnut | `#7b4a29` → `#4d2c17` → `#6d4123` | frames, with 96° grain lines |
| Walnut dark | `#2a1810` | selected tiles, button edge, selection |
| Maple | `#eed6ae` (`--board-light`) | light squares, primary button, step numbers |
| Walnut square | `#a97650` (`--board-dark`) | dark squares |
| Gold-cream | `#f1dfbf` | text on walnut |
| Glass | `#2b231b` → `#0d0a08` radial | camera mirror before video |
| Signal amber | `#d99a3e` | focus ring, pinch ring |
| Done green | `#5fa36b` | completed step, privacy shield |

Wood grain (`repeating-linear-gradient` at 96°) appears only on wood surfaces — it is the material, not decoration.

## Type
- Display: `"Bodoni 72", "Didot", "Bodoni MT", Georgia, serif`, 700, -0.02em, used for the wordmark and mode numerals only.
- Text: system UI sans (`"Segoe UI", -apple-system, …`).
- Code: `"SF Mono", Menlo, Consolas, monospace`, only for real commands.
- Open decision: the display face is the closest installed Didone; self-hosting one (OFL licence) would make Windows/Android match macOS.

## Components
- **Primary button**: maple pill, 2px walnut-dark border, soft offset shadow, inset highlight; hover lifts 1px; disabled shows progress cursor.
- **Mode tile**: big Didone numeral + label + one-line description; selected = walnut-dark fill with gold-cream text; it is a `role="radio"` button.
- **Step marker**: 30px maple circle with number; done = green with a check; current = soft maple halo.
- **Frames**: 14px radius, walnut gradient + grain, inset highlight, deep soft shadow.

## Motion
One authored moment: when the camera starts, the mirror's video and skeleton fade and un-blur in (0.7s, ease-out-expo), the guide fades, and steps slide into a bottom row; each completed step scales slightly. All motion is transform/opacity/filter and is disabled under `prefers-reduced-motion`. During play nothing animates per frame beyond the cursor and dragged piece (MediaPipe shares the main thread).

## Browser surfaces
`::selection` walnut-dark/gold-cream; `:focus-visible` 3px amber outline with 3px offset.
