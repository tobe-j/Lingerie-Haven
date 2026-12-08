// Generates the branded placeholder illustrations in public/placeholders/.
// Run:  node scripts/generate-placeholders.mjs
// Edit a motif below and re-run to change a picture. File names: <category>.svg and <category>--<subcategory>.svg
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "placeholders");

const P = "#4B2D53";
const M = "#B85D78";
const F1 = "#FFFCFA", F2 = "#F3EBE8", F3 = "#E8BEC9", PINK = "#F8E8EC";

const o = (fill, extra = "") =>
  `fill="${fill}" stroke="${P}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" ${extra}`;
const ln = `fill="none" stroke="${P}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
const acc = (w = 4, extra = "") => `fill="none" stroke="${M}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}`;
const bow = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 l-17 -12 v24z M0 0 l17 -12 v24z" fill="${M}" stroke="${P}" stroke-width="4" stroke-linejoin="round"/><circle r="5" fill="${P}"/></g>`;
const heart = (x, y, s = 1, fill = M) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8 C-20 -6 -12 -22 0 -12 C12 -22 20 -6 0 8Z" fill="${fill}" stroke="${P}" stroke-width="3.5" stroke-linejoin="round"/>`;
const star = (x, y, r = 10, fill = M) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return `<polygon points="${pts}" fill="${fill}" stroke="${P}" stroke-width="3" stroke-linejoin="round"/>`;
};
const place = (inner, cx, cy, s, rot = 0) =>
  `<g transform="translate(${cx - 200 * s} ${cy - 200 * s}) scale(${s}) rotate(${rot} 200 200)">${inner}</g>`;
const mirror = (inner) => `<g transform="translate(400 0) scale(-1 1)">${inner}</g>`;

// ------------------------------------------------------------------ motifs (400 x 400 box)
const bra = () => {
  const half = `
    <path d="M112 188 Q98 254 152 282 Q196 278 198 228 Q198 200 176 192 Q140 172 112 188Z" ${o(F3)}/>
    <path d="M124 184 Q114 134 120 92" ${ln}/><path d="M170 188 Q176 140 168 98" ${ln}/>
    <path d="M104 240 Q62 250 50 278 Q96 272 126 282" ${o(F2)}/>
    <path d="M128 226 Q150 250 182 232" ${acc(4)}/>`;
  return `${half}${mirror(half)}${bow(200, 224)}`;
};
const panty = () => `
  <path d="M92 142 H308 L316 196 Q270 222 232 300 Q216 342 200 342 Q184 342 168 300 Q130 222 84 196Z" ${o(F3)}/>
  <path d="M92 142 H308 L311 172 H89Z" ${o(F2)}/>
  <path d="M122 208 Q150 238 174 288" ${acc(4, 'stroke-dasharray="2 9"')}/><path d="M278 208 Q250 238 226 288" ${acc(4, 'stroke-dasharray="2 9"')}/>
  ${bow(200, 172, 0.9)}`;
const braSet = () => place(bra(), 200, 125, 0.8) + place(panty(), 200, 285, 0.55);
const babyDoll = () => `
  <path d="M152 58 L150 128" ${ln}/><path d="M248 58 L250 128" ${ln}/>
  <path d="M128 130 Q150 152 200 128 Q250 152 272 130 L278 182 H122Z" ${o(F3)}/>
  <path d="M122 182 Q96 270 64 336 Q132 358 200 342 Q268 358 336 336 Q304 270 278 182Z" ${o(F2)}/>
  <path d="M64 336 q17 16 34 4 q17 16 34 4 q17 16 34 0 q17 16 34 0 q17 16 34 4 q17 16 34 -4 q17 -2 34 -8" ${acc(4)}/>
  <path d="M140 150 Q165 172 200 152 Q235 172 260 150" ${acc(3.5)}/>
  ${bow(200, 184)}`;
const pantySet = () =>
  place(panty().replace(new RegExp(F3, "g"), F2), 118, 218, 0.5, -10) +
  place(panty(), 282, 218, 0.5, 10) +
  place(panty().replace(new RegExp(F3, "g"), PINK), 200, 232, 0.62);
const hosiery = () => {
  const half = `
    <path d="M200 44 H126 L132 130 Q138 200 142 262 Q144 290 124 300 Q84 318 88 344 Q94 358 120 358 H158 Q184 358 188 326 L198 204 Q200 192 200 180Z" ${o(F3)}/>
    <path d="M154 100 Q162 210 170 316" ${acc(3, 'stroke-dasharray="3 9"')}/>`;
  return `${half}${mirror(half)}<path d="M126 44 H274 L272 80 H128Z" ${o(F2)}/>${bow(200, 62, 0.7)}`;
};
const dressUp = () => `
  <path d="M122 78 Q150 96 200 78 Q250 96 278 78 L292 150 Q270 206 292 258 L282 318 Q200 344 118 318 L108 258 Q130 206 108 150Z" ${o(F3)}/>
  <path d="M122 78 Q130 56 150 64 Q172 56 200 78 Q228 56 250 64 Q270 56 278 78" ${o(F2)}/>
  <path d="M200 90 V330" ${acc(3)}/>
  ${[110, 148, 186, 224, 262, 300].map((y) => `<path d="M176 ${y} L224 ${y + 30} M224 ${y} L176 ${y + 30}" ${acc(4)}/>`).join("")}
  <path d="M146 100 L136 316 M254 100 L264 316" ${ln.replace('stroke-width="5"', 'stroke-width="3" stroke-dasharray="2 9"')}/>`;
const tee = () => `
  <path d="M142 70 Q200 112 258 70 L336 126 L304 176 L274 154 L274 336 H126 L126 154 L96 176 L64 126Z" ${o(F3)}/>
  <path d="M142 70 Q200 112 258 70" ${ln}/><path d="M148 84 Q200 122 252 84" ${acc(3.5)}/>
  <path d="M126 154 L96 176 M274 154 L304 176" ${ln}/>`;
const singlet = () => `
  <path d="M128 66 H168 Q200 158 232 66 H272 L286 150 Q270 206 278 336 H122 Q130 206 114 150Z" ${o(F3)}/>
  <path d="M168 66 Q200 158 232 66" ${ln}/><path d="M178 80 Q200 140 222 80" ${acc(3.5)}/>
  <path d="M114 150 Q120 150 124 156 M286 150 Q280 150 276 156" ${ln}/>
  <path d="M136 296 H264" ${acc(4, 'stroke-dasharray="2 9"')}/>`;
const boxers = (kid = false) => `
  <path d="M96 92 H304 L316 192 Q312 270 320 340 H230 L200 246 L170 340 H80 Q88 270 84 192Z" ${o(F3)}/>
  <path d="M96 92 H304 L307 124 H93Z" ${o(F2)}/>
  <path d="M96 108 H304" ${acc(3.5, 'stroke-dasharray="3 7"')}/>
  <path d="M200 124 V190 Q200 206 214 206" ${ln.replace('stroke-width="5"', 'stroke-width="3.5"')}/>
  ${kid
    ? [[130, 170], [270, 176], [150, 250], [256, 258], [112, 300], [290, 302]].map(([x, y]) => star(x, y, 10)).join("")
    : [150, 190, 230, 270].map((y) => `<path d="M${y < 200 ? 104 : 92} ${y} L${y < 200 ? 176 : 170} ${y + 14} M${y < 200 ? 296 : 308} ${y} L${y < 200 ? 224 : 230} ${y + 14}" ${acc(3.5, 'stroke-opacity=".7"')}/>`).join("")}`;
const sock = () => {
  const one = (fill) => `
    <path d="M150 62 H232 V226 Q234 256 282 272 Q332 290 324 332 Q318 352 284 352 H190 Q150 352 150 300Z" ${o(fill)}/>
    <path d="M150 62 H232 V104 H150Z" ${o(F2)}/>
    <path d="M150 124 H232 M150 142 H232" ${acc(4)}/>
    <path d="M150 300 Q170 312 192 300" ${acc(3.5)}/>`;
  return place(one(F2), 160, 214, 0.9, -8) + place(one(F3), 244, 200, 0.9, 6);
};
const pyjamas = (kid = false) => {
  const top = `
    <path d="M144 68 L200 118 L256 68 L330 116 L304 170 L272 148 L272 330 H128 L128 148 L96 170 L70 116Z" ${o(F3)}/>
    <path d="M144 68 L200 118 L256 68 L240 62 L200 98 L160 62Z" ${o(F2)}/>
    <path d="M200 118 V330" ${ln.replace('stroke-width="5"', 'stroke-width="3.5"')}/>
    ${[160, 210, 260].map((y) => `<circle cx="200" cy="${y}" r="6" fill="${M}" stroke="${P}" stroke-width="3"/>`).join("")}
    ${kid ? star(160, 200, 11) + star(240, 236, 11) : `<path d="M142 188 H176 V222 H142Z" ${acc(3.5)}/>`}`;
  const pants = `
    <path d="M124 60 H276 L290 150 L284 340 H214 L200 190 L186 340 H116 L110 150Z" ${o(F2)}/>
    <path d="M124 60 H276 V84 H124Z" ${o(F3)}/><path d="M124 96 H276" ${acc(3.5, 'stroke-dasharray="3 7"')}/>
    ${kid ? star(150, 190, 10) + star(252, 230, 10) : ""}`;
  return place(top, 200, 118, 0.72) + place(pants, 200, 282, 0.56);
};
const robe = () => `
  <path d="M118 70 L160 62 L200 150 L240 62 L282 70 L304 126 L350 246 L306 262 L292 184 L284 340 H116 L108 184 L94 262 L50 246 L96 126Z" ${o(F3)}/>
  <path d="M160 62 L200 150 L240 62 L262 70 L200 190 L138 70Z" ${o(F2)}/>
  <path d="M108 226 H292 V252 H108Z" ${o(M)}/>
  <path d="M200 252 Q176 290 170 322 M200 252 Q224 290 230 322" ${o(M)}/>
  <circle cx="200" cy="240" r="9" fill="${P}"/>`;
const bubbles = (list) =>
  list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".75" stroke="${P}" stroke-width="3"/><path d="M${x - r * 0.45} ${y - r * 0.2} Q${x - r * 0.35} ${y - r * 0.5} ${x} ${y - r * 0.55}" ${acc(2.5)}/>`).join("");
const bodyWash = () => `
  <path d="M146 130 H254 Q268 150 268 190 V320 Q268 346 242 346 H158 Q132 346 132 320 V190 Q132 150 146 130Z" ${o(F3)}/>
  <path d="M164 92 H236 V130 H164Z" ${o(F2)}/><path d="M176 70 H224 V92 H176Z" ${o(M)}/>
  <path d="M156 214 H244 V284 H156Z" ${o(F1)}/>
  <path d="M200 226 q-14 20 0 34 q14 -14 0 -34" fill="${M}" stroke="${P}" stroke-width="3"/>
  ${bubbles([[92, 150, 22], [310, 112, 16], [330, 210, 26], [78, 260, 14], [112, 90, 10]])}`;
const pumpBottle = (swirl = true) => `
  <path d="M150 150 H250 Q264 168 264 204 V318 Q264 346 238 346 H162 Q136 346 136 318 V204 Q136 168 150 150Z" ${o(F3)}/>
  <path d="M176 136 H224 V150 H176Z" ${o(F2)}/>
  <path d="M200 136 V84 Q200 64 220 64 H262 Q276 64 276 78 L276 86 H228" ${o(F2)}/>
  <path d="M160 216 H240 V286 H160Z" ${o(F1)}/>
  ${swirl ? `<path d="M176 262 Q188 226 200 252 Q212 226 224 262" ${acc(4)}/>` : ""}`;
const bodySpray = () => `
  <path d="M146 150 H246 V332 Q246 350 228 350 H164 Q146 350 146 332Z" ${o(F3)}/>
  <path d="M146 150 Q146 116 196 112 Q246 116 246 150Z" ${o(F2)}/>
  <path d="M170 112 V86 H224 V112" ${o(F2)}/><path d="M224 96 H252" ${o(F2)}/>
  <path d="M164 206 H228 V288 H164Z" ${o(F1)}/>
  <path d="M184 270 Q196 226 208 270" ${acc(4)}/>
  <circle cx="270" cy="92" r="4" fill="${M}"/><circle cx="292" cy="76" r="5" fill="${P}" fill-opacity=".5"/><circle cx="296" cy="104" r="4" fill="${M}"/><circle cx="318" cy="90" r="6" fill="${P}" fill-opacity=".4"/><circle cx="330" cy="118" r="4" fill="${M}"/><circle cx="276" cy="124" r="4" fill="${P}" fill-opacity=".4"/>`;
const perfume = () => `
  <path d="M120 170 Q120 146 144 146 H256 Q280 146 280 170 V316 Q280 346 250 346 H150 Q120 346 120 316Z" ${o(F3)}/>
  <path d="M136 176 Q136 162 150 162 H250" ${acc(3, 'stroke-opacity=".7"')}/>
  <path d="M166 146 V122 H234 V146" ${o(F2)}/>
  <path d="M158 122 H242 V92 Q242 76 226 76 H174 Q158 76 158 92Z" ${o(M)}/>
  <path d="M144 218 H256 V292 H144Z" ${o(F1)}/>
  <path d="M200 232 L216 255 L200 278 L184 255Z" fill="${M}" stroke="${P}" stroke-width="3" stroke-linejoin="round"/>
  ${star(318, 70, 14)}${star(86, 118, 10)}${star(330, 150, 7)}`;
const bodyOil = () => `
  <path d="M150 132 H250 Q266 156 266 196 V320 Q266 346 240 346 H160 Q134 346 134 320 V196 Q134 156 150 132Z" ${o(F3)}/>
  <path d="M176 132 V104 H224 V132" ${o(F2)}/>
  <path d="M180 104 Q180 52 200 52 Q220 52 220 104Z" ${o(M)}/>
  <path d="M154 210 H246 V286 H154Z" ${o(F1)}/>
  <path d="M200 222 q-18 24 0 40 q18 -16 0 -40" fill="${M}" stroke="${P}" stroke-width="3"/>
  <path d="M312 120 Q290 154 312 176 Q334 154 312 120Z" fill="${M}" stroke="${P}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M86 170 Q70 192 86 208 Q102 192 86 170Z" fill="${PINK}" stroke="${P}" stroke-width="3.5" stroke-linejoin="round"/>`;
const scrub = () => `
  <path d="M104 200 H296 V312 Q296 344 262 344 H138 Q104 344 104 312Z" ${o(F3)}/>
  <path d="M96 150 Q96 128 120 128 H280 Q304 128 304 150 V200 H96Z" ${o(F2)}/>
  <path d="M96 164 H304" ${acc(3.5, 'stroke-dasharray="3 7"')}/>
  <path d="M130 236 H270 V300 H130Z" ${o(F1)}/>
  <path d="M158 278 Q176 246 194 270 Q212 246 232 278" ${acc(4)}/>
  ${[[78, 330], [96, 352], [60, 352], [322, 336], [344, 352], [306, 354], [320, 308], [84, 304]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 5 : 4}" fill="${i % 2 ? M : P}" fill-opacity=".8"/>`).join("")}`;
const kidsNightdress = () => `
  <path d="M146 76 Q120 70 108 100 Q130 118 150 108 Q162 98 168 90" ${o(F2)}/>
  <path d="M254 76 Q280 70 292 100 Q270 118 250 108 Q238 98 232 90" ${o(F2)}/>
  <path d="M146 76 Q200 112 254 76 L262 150 Q276 250 322 336 Q200 360 78 336 Q124 250 138 150Z" ${o(F3)}/>
  <path d="M146 76 Q200 112 254 76" ${ln}/>
  <path d="M82 336 q15 14 30 2 q15 14 30 2 q15 14 30 0 q15 14 30 0 q15 14 30 2 q15 14 30 -2 q15 -2 30 -4" ${acc(4)}/>
  ${heart(200, 190, 1.5)}${star(120, 270, 9)}${star(284, 254, 9)}
  <path d="M330 56 a22 22 0 1 0 16 36 a17 17 0 1 1 -16 -36z" fill="${M}" stroke="${P}" stroke-width="3" stroke-linejoin="round"/>`;
const camisole = () => `
  <path d="M146 66 L150 120 M254 66 L250 120" ${ln}/>
  <path d="M130 120 Q200 156 270 120 L280 196 Q268 262 282 336 H118 Q132 262 120 196Z" ${o(F3)}/>
  <path d="M130 120 Q200 156 270 120" ${ln}/>
  ${heart(200, 204, 1.6)}`;
const girlsPantySet = () => place(camisole(), 200, 122, 0.7) + place(panty().replace(new RegExp(F3, "g"), PINK), 200, 272, 0.6) + star(84, 280, 10) + star(316, 280, 10);
const girlsSwim = () => `
  <path d="M148 62 L156 128 M252 62 L244 128" ${ln}/>
  <path d="M132 124 Q200 168 268 124 L274 196 Q262 226 232 238 L168 238 Q138 226 126 196Z" ${o(F3)}/>
  <path d="M168 238 L232 238 Q252 290 256 300 L144 300 Q148 290 168 238Z" ${o(F2)}/>
  <path d="M120 300 Q130 340 160 336 Q180 350 200 336 Q220 350 240 336 Q270 340 280 300Z" ${o(PINK)}/>
  <path d="M130 124 Q200 168 270 124" ${ln}/>
  ${heart(200, 190, 1.4)}${star(112, 244, 9)}${star(288, 250, 9)}
  <circle cx="338" cy="78" r="20" fill="${M}" fill-opacity=".9" stroke="${P}" stroke-width="3.5"/>`;
const boysSwim = () => `
  <path d="M100 100 H300 L312 190 Q308 260 316 322 H230 Q208 262 200 262 Q192 262 170 322 H84 Q92 260 88 190Z" ${o(F3)}/>
  <path d="M100 100 H300 L303 132 H97Z" ${o(F2)}/>
  <path d="M176 122 Q168 146 176 160 M224 122 Q232 146 224 160" ${acc(3.5)}/>
  ${[0, 1, 2].map((i) => `<path d="M92 ${178 + i * 34} q14 -14 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0" ${acc(3.5, 'stroke-opacity=".8"')}/>`).join("")}`;
const onesie = () => `
  <path d="M146 62 Q200 98 254 62 L322 108 L298 166 L268 148 L268 258 Q268 300 250 320 L250 350 H150 L150 320 Q132 300 132 258 L132 148 L102 166 L78 108Z" ${o(F3)}/>
  <path d="M146 62 Q200 98 254 62" ${ln}/><path d="M150 76 Q200 110 250 76" ${acc(3.5)}/>
  <path d="M132 148 L102 166 M268 148 L298 166" ${ln}/>
  <circle cx="162" cy="332" r="6" fill="${M}" stroke="${P}" stroke-width="3"/><circle cx="200" cy="332" r="6" fill="${M}" stroke="${P}" stroke-width="3"/><circle cx="238" cy="332" r="6" fill="${M}" stroke="${P}" stroke-width="3"/>
  ${star(200, 200, 22)}${heart(160, 252, 0.9)}${heart(240, 252, 0.9)}`;
const tote = () => `
  <path d="M148 120 Q148 40 200 40 Q252 40 252 120" ${ln.replace('stroke-width="5"', 'stroke-width="9"')}/>
  <path d="M100 118 H300 L318 340 H82Z" ${o(F3)}/>
  <path d="M100 118 H300 L303 146 H97Z" ${o(F2)}/>
  <circle cx="200" cy="226" r="40" fill="${F1}" stroke="${P}" stroke-width="4"/>
  ${heart(200, 226, 1.5)}`;
const toiletryBag = () => `
  <path d="M170 112 Q170 74 200 74 Q230 74 230 112" ${ln.replace('stroke-width="5"', 'stroke-width="7"')}/>
  <path d="M70 130 H330 L346 316 Q346 342 318 342 H82 Q54 342 54 316Z" ${o(F3)}/>
  <path d="M70 130 H330 V164 H70Z" ${o(F2)}/>
  <path d="M82 148 H318" ${ln.replace('stroke-width="5"', 'stroke-width="3.5"').replace('fill="none"', 'fill="none" stroke-dasharray="4 6"')}/>
  <rect x="300" y="138" width="22" height="20" rx="6" fill="${M}" stroke="${P}" stroke-width="3.5"/>
  <path d="M120 236 H280 V292 H120Z" ${o(F1)}/>
  <path d="M146 276 Q164 248 180 268 Q198 248 216 276" ${acc(4)}/>
  <path d="M104 126 V60 Q104 52 112 52 Q120 52 120 60 V126" ${o(F1)}/>
  <path d="M104 78 H120 M104 92 H120 M104 106 H120" ${acc(3)}/>`;
const makeupBag = () => `
  <path d="M130 130 L110 50 M162 132 L156 44" ${o(F2)}/><path d="M108 50 q-4 -16 8 -22 q10 -2 14 14 l-2 12z" fill="${M}" stroke="${P}" stroke-width="3.5" stroke-linejoin="round"/><path d="M150 44 Q156 20 168 30 L166 46z" ${o(F1)}/>
  <rect x="244" y="62" width="34" height="68" rx="5" ${o(F1)}/><path d="M248 62 V40 Q248 32 261 32 Q274 32 274 40 V62" ${o(M)}/>
  <path d="M64 140 H336 Q352 140 346 160 L330 320 Q326 344 300 344 H100 Q74 344 70 320 L54 160 Q48 140 64 140Z" ${o(F3)}/>
  <path d="M64 140 H336 L338 172 H62Z" ${o(F2)}/>
  <path d="M72 156 H328" ${ln.replace('stroke-width="5"', 'stroke-width="3.5"').replace('fill="none"', 'fill="none" stroke-dasharray="4 6"')}/>
  <rect x="318" y="146" width="22" height="20" rx="6" fill="${M}" stroke="${P}" stroke-width="3.5"/>
  ${heart(200, 262, 1.8)}`;
const handbag = () => `
  <path d="M142 128 Q142 52 200 52 Q258 52 258 128" ${ln.replace('stroke-width="5"', 'stroke-width="8"')}/>
  <path d="M96 124 H304 Q330 124 334 150 L346 306 Q348 342 314 342 H86 Q52 342 54 306 L66 150 Q70 124 96 124Z" ${o(F3)}/>
  <path d="M70 150 Q200 214 330 150 L334 150 L330 190 Q200 250 70 190Z" ${o(F2)}/>
  <path d="M200 208 V238" ${ln}/><circle cx="200" cy="246" r="14" fill="${M}" stroke="${P}" stroke-width="4"/>
  <path d="M104 290 H296" ${acc(3.5, 'stroke-dasharray="4 7"')}/>`;
const book = (rot = 0, fill = F3, w = 210) => `<g transform="rotate(${rot} 200 200)">
  <path d="M${200 - w / 2} 140 H${200 + w / 2} V292 H${200 - w / 2}Z" ${o(fill)}/>
  <path d="M${200 - w / 2} 140 V292 H${200 - w / 2 + 22} V140Z" fill="${P}" fill-opacity=".18" stroke="${P}" stroke-width="4"/>
  <path d="M${200 - w / 2 + 50} 176 H${200 + w / 2 - 28}M${200 - w / 2 + 50} 198 H${200 + w / 2 - 54}" ${acc(4)}/>
  <path d="M${200 + w / 2 - 44} 292 V328 L${200 + w / 2 - 30} 316 L${200 + w / 2 - 16} 328 V292" fill="${M}" stroke="${P}" stroke-width="3.5" stroke-linejoin="round"/></g>`;
const books = () => `
  <path d="M96 300 H304 V332 Q304 344 292 344 H108 Q96 344 96 332Z" ${o(F2)}/><path d="M96 316 H304" ${acc(3.5, 'stroke-dasharray="4 8"')}/>
  <path d="M110 244 H292 V300 H110Z" ${o(PINK)}/><path d="M128 262 H236" ${acc(4)}/>
  ${place(book(0, F3, 190), 200, 156, 0.62, -6)}
  ${star(330, 110, 12)}${star(70, 150, 9)}`;
const hanger = () => `
  <path d="M200 120 Q200 84 226 84 Q252 84 252 108 Q252 126 232 134" ${ln.replace('stroke-width="5"', 'stroke-width="7"')}/>
  <path d="M200 140 L64 248 Q44 266 66 272 H334 Q356 266 336 248 L200 140Z" ${o(F3)}/>
  <path d="M120 272 H280" ${acc(4)}/>${heart(200, 222, 1.7)}`;

// ------------------------------------------------------------------ registry
const CATEGORIES = [
  { name: "Lingerie", slug: "lingerie", image: "/hero-lingerie.png", subs: [
    ["Bras", bra], ["Bra sets", braSet], ["Baby dolls", babyDoll], ["Panties", panty], ["Panty sets", pantySet], ["Hosiery", hosiery], ["Dress ups", dressUp] ] },
  { name: "Shapewear", slug: "shapewear", image: "/shapewear.png", subs: [] },
  { name: "Nightwear", slug: "nightwear", image: "/nightwear.png", subs: [] },
  { name: "Swimwear", slug: "swimwear", image: "/swimwear.png", subs: [] },
  { name: "Men’s wear", slug: "mens-wear", image: "/mens-wear.png", subs: [
    ["Boxers", () => boxers()], ["Inner shirts", tee], ["Pyjamas", () => pyjamas()], ["Singlets", singlet], ["Sock", sock], ["Robes", robe] ] },
  { name: "Bath and Body", slug: "bath-and-body", image: "/bath-and-body.png", subs: [
    ["Body washes", bodyWash], ["Body sprays", bodySpray], ["Perfumes", perfume], ["Body oils", bodyOil], ["Body scrubs", scrub], ["Body lotions", () => pumpBottle()] ] },
  { name: "Kids wear", slug: "kids-wear", art: onesie, subs: [
    ["Girls nightwear", kidsNightdress], ["Girls panty set", girlsPantySet], ["Girls swim", girlsSwim], ["Boys boxers", () => boxers(true)], ["Boys pyjamas", () => pyjamas(true)], ["Boys swim", boysSwim] ] },
  { name: "Accessories", slug: "accessories", image: "/accessories.png", subs: [
    ["Tote bags", tote], ["Toiletry bags", toiletryBag], ["Makeup bags", makeupBag], ["Bags", handbag], ["Books", books] ] },
];

const slugify = (s) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function wrap({ label, art }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" role="img" aria-label="${esc(label)}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCFA"/><stop offset="1" stop-color="#F3EBE8"/></linearGradient></defs>
<rect width="600" height="800" fill="url(#bg)"/>
<rect x="24" y="24" width="552" height="752" fill="none" stroke="#E7DCD8" stroke-width="2"/>
<ellipse cx="300" cy="568" rx="150" ry="10" fill="#241627" fill-opacity=".06"/>
<g transform="translate(100 188)"><g transform="translate(200 204) scale(1.1) translate(-200 -200)">${art}</g></g>
</svg>
`;
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".svg")) fs.unlinkSync(path.join(OUT, f));
let count = 0;
const write = (file, svg) => { fs.writeFileSync(path.join(OUT, file), svg); count++; };
for (const c of CATEGORIES) {
  if (!c.image) write(`${c.slug}.svg`, wrap({ label: c.name, art: c.art() }));
  for (const [sub, art] of c.subs) write(`${c.slug}--${slugify(sub)}.svg`, wrap({ label: sub, art: art() }));
}
write("default.svg", wrap({ label: "Intimates", art: hanger() }));
console.log(`Wrote ${count} placeholders to ${OUT}`);
