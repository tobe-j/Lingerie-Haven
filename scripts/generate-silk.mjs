// Generates the white satin drape (inspired by the top-right corner of the relaunch poster) in public/silk/.
// Run:  node scripts/generate-silk.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "silk");

// The cloth's left edge: a long sweep from the top, a rolled fold, then a hanging tail.
const EDGE = "M262 0 C266 70 290 142 352 192 C410 238 468 262 500 322 C516 352 512 384 490 410 C470 436 470 480 490 520 C504 546 528 560 560 568";
const SILHOUETTE = `${EDGE} L560 0 Z`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 640" width="560" height="640" aria-hidden="true">
<defs>
  <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="0.35">
    <stop offset="0" stop-color="#F1E7ED"/><stop offset=".32" stop-color="#FFFFFF"/><stop offset=".62" stop-color="#FAF5F8"/><stop offset="1" stop-color="#FFFFFF"/>
  </linearGradient>
  <linearGradient id="roll" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset=".3" stop-color="#E9DEE6"/><stop offset=".55" stop-color="#FFFFFF"/><stop offset=".8" stop-color="#EBE1E8"/><stop offset="1" stop-color="#FFFFFF"/>
  </linearGradient>
  <filter id="b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="b7" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="b16" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
</defs>

<g>
  <!-- soft shadow the cloth throws on the page -->
  <path d="${SILHOUETTE}" transform="translate(-22 8)" fill="#8F7A96" opacity=".30" filter="url(#b16)"/>
  <path d="${SILHOUETTE}" transform="translate(-7 3)" fill="#9C86A2" opacity=".28" filter="url(#b7)"/>

  <!-- the cloth -->
  <path d="${SILHOUETTE}" fill="url(#cloth)"/>

  <!-- creases (soft shadow in the folds) -->
  <g fill="none" stroke-linecap="round" filter="url(#b7)">
    <path d="M334 0 C340 92 376 172 432 216 C472 248 502 284 514 336" stroke="#C4AEC0" stroke-width="22" opacity=".7"/>
    <path d="M418 0 C422 84 450 146 498 184 C526 208 546 244 552 296" stroke="#D6C6D1" stroke-width="16" opacity=".55"/>
    <path d="M512 430 C526 470 540 520 560 548" stroke="#D2C1CD" stroke-width="18" opacity=".6"/>
    <path d="M452 0 C458 60 476 110 512 150" stroke="#CDB9C8" stroke-width="14" opacity=".5"/>
  </g>

  <!-- satin highlights between the creases -->
  <g fill="none" stroke="#fff" stroke-linecap="round" filter="url(#b3)">
    <path d="M376 0 C380 88 410 158 466 202 C504 230 528 266 538 318" stroke-width="20" opacity=".95"/>
    <path d="M300 0 C304 70 326 128 372 168" stroke-width="12" opacity=".85"/>
    <path d="M530 0 C534 70 550 130 556 196" stroke-width="14" opacity=".9"/>
  </g>

  <!-- the rolled edge -->
  <path d="M356 196 C412 240 470 264 500 324 C514 352 510 382 490 408" fill="none" stroke="#B9A5B5" stroke-width="22" stroke-linecap="round" opacity=".38" filter="url(#b7)" transform="translate(7 11)"/>
  <path d="M356 196 C412 240 470 264 500 324 C514 352 510 382 490 408" fill="none" stroke="url(#roll)" stroke-width="26" stroke-linecap="round"/>
  <path d="M358 190 C414 232 470 256 498 316 C510 342 506 372 488 398" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".95" filter="url(#b3)"/>

  <!-- the hanging tail -->
  <path d="M488 416 C470 440 470 482 490 520 C504 546 528 558 556 565" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".95" filter="url(#b3)"/>
  <path d="M500 428 C486 452 488 488 506 520 C518 542 538 556 560 562" fill="none" stroke="#CDBBC8" stroke-width="12" stroke-linecap="round" opacity=".5" filter="url(#b7)"/>

  <!-- crisp rim of light on the edge -->
  <path d="${EDGE}" fill="none" stroke="#fff" stroke-width="2.5" opacity=".95"/>
  <path d="${EDGE}" fill="none" stroke="#D9CBD6" stroke-width="1" opacity=".55" transform="translate(-1.5 .5)"/>
</g>

</svg>
`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "silk-corner.svg"), svg);
console.log("Wrote", path.join(OUT, "silk-corner.svg"), `(${(svg.length / 1024).toFixed(1)} KB)`);
