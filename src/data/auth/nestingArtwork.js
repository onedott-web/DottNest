/**
 * Deterministic, art-directed SVG laser-cutting parts for the Interactive Nesting Canvas.
 * Sheet dimensions in viewBox space: x=70..750 (width 680), y=46..386 (height 340) -> exact 2:1 ratio (1220mm x 610mm).
 */

export const SHEET_BOX = Object.freeze({
  x: 70,
  y: 46,
  width: 680,
  height: 340,
});

// 19 settled static parts arranged with consistent cutting clearance inside (70..750, 46..386)
export const SETTLED_PARTS = [
  // Bold 'R' (with enclosed counter hole) - dark charcoal fill
  {
    id: "letter-R",
    d: "M 86 64 H 136 C 158 64 170 76 170 96 C 170 112 160 124 146 128 L 172 174 H 146 L 122 130 H 108 V 174 H 86 Z M 108 82 V 112 H 134 C 144 112 148 106 148 97 C 148 88 144 82 134 82 Z",
    variant: "charcoal",
  },
  // Bold 'A' (with triangular counter hole) - soft neutral fill
  {
    id: "letter-A",
    d: "M 212 64 H 236 L 270 174 H 246 L 238 148 H 208 L 200 174 H 178 Z M 223 92 L 213 128 H 233 Z",
    variant: "neutral",
  },
  // Bold 'B' (with 2 enclosed holes) - outline only
  {
    id: "letter-B",
    d: "M 282 64 H 332 C 350 64 360 74 360 88 C 360 100 352 108 342 112 C 356 116 364 126 364 142 C 364 160 350 174 330 174 H 282 Z M 304 82 V 104 H 328 C 336 104 340 99 340 93 C 340 86 336 82 328 82 Z M 304 122 V 154 H 330 C 340 154 344 148 344 138 C 344 128 340 122 330 122 Z",
    variant: "outline",
  },
  // Bold 'G' - soft neutral fill
  {
    id: "letter-G",
    d: "M 426 64 C 448 64 464 76 468 96 H 444 C 441 86 435 82 425 82 C 408 82 398 96 398 119 C 398 142 408 156 426 156 C 439 156 447 148 449 134 H 426 V 116 H 470 V 174 H 452 L 450 162 C 443 170 434 174 422 174 C 392 174 374 152 374 119 C 374 86 394 64 426 64 Z",
    variant: "neutral",
  },
  // Bold 'K' - dark charcoal fill
  {
    id: "letter-K",
    d: "M 482 64 H 504 V 110 L 544 64 H 570 L 526 114 L 572 174 H 544 L 512 128 L 504 136 V 174 H 482 Z",
    variant: "charcoal",
  },
  // Slotted mounting plate with 2 circular holes - neutral fill
  {
    id: "slotted-plate",
    d: "M 584 64 H 732 A 10 10 0 0 1 742 74 V 112 A 10 10 0 0 1 732 122 H 584 A 10 10 0 0 1 574 112 V 74 A 10 10 0 0 1 584 64 Z M 602 84 A 9 9 0 1 0 602 102 A 9 9 0 1 0 602 84 Z M 644 87 H 676 A 6 6 0 0 1 676 99 H 644 A 6 6 0 0 1 644 87 Z M 714 84 A 9 9 0 1 0 714 102 A 9 9 0 1 0 714 84 Z",
    variant: "neutral",
  },
  // Circular ring - outline
  {
    id: "ring-1",
    d: "M 616 132 A 30 30 0 1 0 616 192 A 30 30 0 1 0 616 132 Z M 616 146 A 16 16 0 1 1 616 178 A 16 16 0 1 1 616 146 Z",
    variant: "outline",
  },
  // Number '8' (with 2 enclosed holes) - neutral
  {
    id: "digit-8",
    d: "M 684 132 C 702 132 714 142 714 156 C 714 166 708 173 700 177 C 710 182 716 191 716 204 C 716 222 702 234 684 234 C 666 234 652 222 652 204 C 652 191 658 182 668 177 C 660 173 654 166 654 156 C 654 142 666 132 684 132 Z M 684 147 C 676 147 672 152 672 158 C 672 165 676 170 684 170 C 692 170 696 165 696 158 C 696 152 692 147 684 147 Z M 684 185 C 674 185 669 192 669 202 C 669 212 674 219 684 219 C 694 219 699 212 699 202 C 699 192 694 185 684 185 Z",
    variant: "neutral",
  },
  // Bold 'M' - neutral
  {
    id: "letter-M",
    d: "M 86 188 H 112 L 136 246 L 160 188 H 186 V 296 H 164 V 224 L 142 278 H 130 L 108 224 V 296 H 86 Z",
    variant: "neutral",
  },
  // Bold 'S' - outline
  {
    id: "letter-S",
    d: "M 232 188 C 254 188 268 200 268 218 H 246 C 246 208 240 204 231 204 C 221 204 216 209 216 216 C 216 224 224 227 237 231 C 256 236 270 245 270 264 C 270 284 254 298 230 298 C 206 298 192 284 192 264 H 214 C 214 274 221 280 231 280 C 242 280 248 274 248 266 C 248 258 240 254 226 250 C 208 245 194 236 194 218 C 194 200 209 188 232 188 Z",
    variant: "outline",
  },
  // Bold 'N' - dark charcoal
  {
    id: "letter-N",
    d: "M 282 188 H 304 L 340 256 V 188 H 362 V 296 H 340 L 304 228 V 296 H 282 Z",
    variant: "charcoal",
  },
  // Rounded triangular gusset with center hole - neutral
  {
    id: "triangle-gusset",
    d: "M 382 190 Q 382 182 390 186 L 460 226 Q 468 231 460 236 L 390 276 Q 382 280 382 272 Z M 404 220 A 10 10 0 1 0 404 240 A 10 10 0 1 0 404 220 Z",
    variant: "neutral",
  },
  // Number '2' - neutral
  {
    id: "digit-2",
    d: "M 480 218 C 480 198 494 186 514 186 C 534 186 546 198 546 214 C 546 228 538 238 522 252 L 504 268 H 548 V 286 H 478 V 270 L 512 240 C 522 230 526 223 526 215 C 526 206 520 201 513 201 C 504 201 499 208 499 218 Z",
    variant: "neutral",
  },
  // Rounded rectangular flange with 4 mounting holes - outline
  {
    id: "flange-rect",
    d: "M 92 310 H 196 A 10 10 0 0 1 206 320 V 364 A 10 10 0 0 1 196 374 H 92 A 10 10 0 0 1 82 364 V 320 A 10 10 0 0 1 92 310 Z M 102 322 A 5 5 0 1 0 102 332 A 5 5 0 1 0 102 322 Z M 186 322 A 5 5 0 1 0 186 332 A 5 5 0 1 0 186 322 Z M 102 352 A 5 5 0 1 0 102 362 A 5 5 0 1 0 102 352 Z M 186 352 A 5 5 0 1 0 186 362 A 5 5 0 1 0 186 352 Z",
    variant: "outline",
  },
  // Number '5' - charcoal
  {
    id: "digit-5",
    d: "M 224 310 H 276 V 326 H 242 L 240 336 C 244 334 250 333 255 333 C 272 333 282 343 282 356 C 282 370 270 378 252 378 C 234 378 222 369 220 357 H 240 C 242 362 246 365 252 365 C 259 365 264 361 264 355 C 264 349 259 345 251 345 C 245 345 241 347 238 350 L 222 346 Z",
    variant: "charcoal",
  },
  // Small circular ring - neutral
  {
    id: "ring-2",
    d: "M 326 312 A 30 30 0 1 0 326 372 A 30 30 0 1 0 326 312 Z M 326 328 A 14 14 0 1 1 326 360 A 14 14 0 1 1 326 328 Z",
    variant: "neutral",
  },
  // Lowercase 'a' - outline
  {
    id: "lower-a",
    d: "M 392 316 C 406 316 416 324 416 338 V 374 H 398 V 367 C 393 373 386 376 378 376 C 367 376 360 369 360 359 C 360 347 370 341 386 341 H 398 V 338 C 398 332 394 329 388 329 C 382 329 378 332 377 336 H 361 C 363 324 374 316 392 316 Z M 398 352 H 386 C 380 352 376 355 376 359 C 376 363 380 365 385 365 C 392 365 398 360 398 354 Z",
    variant: "outline",
  },
  // Small star - charcoal
  {
    id: "star-1",
    d: "M 454 312 L 463 332 L 485 335 L 469 350 L 473 372 L 454 361 L 435 372 L 439 350 L 423 335 L 445 332 Z",
    variant: "charcoal",
  },
  // Curved signage contour - neutral
  {
    id: "signage-wave",
    d: "M 642 250 C 670 250 692 266 710 266 C 724 266 736 258 742 252 V 296 C 728 304 712 308 696 308 C 672 308 654 294 636 294 C 622 294 610 302 604 308 V 264 C 616 255 628 250 642 250 Z",
    variant: "neutral",
  },
];

// 3 animated active parts that highlight in orange, rotate, and settle cleanly into empty pockets
export const ANIMATED_PARTS = [
  {
    id: "active-bracket",
    className: "partBracket",
    // Settled center around (520, 336) in an L-bracket shape
    d: "M 494 298 H 522 V 348 H 572 V 374 H 494 Z",
    bbox: { x: 488, y: 292, width: 90, height: 88 },
    pivot: "533px 336px",
  },
  {
    id: "active-component",
    className: "partBadge",
    // Settled around (560, 200) - compact notched cam / signage tab with hole
    d: "M 558 192 H 628 L 638 206 V 238 H 558 Z M 586 206 A 9 9 0 1 0 586 224 A 9 9 0 1 0 586 206 Z",
    bbox: { x: 552, y: 186, width: 92, height: 58 },
    pivot: "598px 215px",
  },
  {
    id: "active-slot-tab",
    className: "partTab",
    // Settled around (602..736, 322..374) - rounded decorative contour with center slot
    d: "M 594 322 H 726 A 12 12 0 0 1 738 334 V 362 A 12 12 0 0 1 726 374 H 594 A 12 12 0 0 1 582 362 V 334 A 12 12 0 0 1 594 322 Z M 632 342 H 688 A 6 6 0 0 1 688 354 H 632 A 6 6 0 0 1 632 342 Z",
    bbox: { x: 576, y: 316, width: 168, height: 64 },
    pivot: "660px 348px",
  },
];
