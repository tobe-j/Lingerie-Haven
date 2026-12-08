"use client";

import { useState } from "react";
import { useStore } from "./StoreProvider";

const CUPS = ["A", "B", "C", "D", "DD", "E", "F", "G"];

/** Same sizing maths as the original calculateSisterSize(). */
export function calculateBraSize(underbust: number, bust: number) {
  const diff = bust - underbust;
  const cup = diff > 0 && diff <= CUPS.length ? CUPS[diff - 1] : "A";
  const roundedBand = underbust % 2 === 0 ? underbust : underbust + 1;
  const sisterBand = roundedBand + 2;
  const sisterCupIdx = CUPS.indexOf(cup) - 1;
  const sisterCup = sisterCupIdx >= 0 ? CUPS[sisterCupIdx] : cup;
  return { primary: `${roundedBand}${cup}`, sister: `${sisterBand}${sisterCup}` };
}

export function SizeMatcherModal() {
  const { modals, closeModal } = useStore();
  const [underbust, setUnderbust] = useState(32);
  const [bust, setBust] = useState(36);
  if (!modals.size) return null;

  const result = calculateBraSize(underbust, bust);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-matcher-title"
      className="fixed inset-0 z-50 bg-lh-plum/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white max-w-lg w-full p-6 sm:p-8 border border-lh-border max-h-[90vh] overflow-y-auto rounded-sm shadow-2xl">
        <div className="flex justify-between items-center pb-4 border-b border-lh-border">
          <h3 id="size-matcher-title" className="serif-title text-2xl font-semibold text-lh-purple">Bra Size Matcher</h3>
          <button
            type="button"
            onClick={() => closeModal("size")}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center text-lh-muted hover:text-lh-purple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6 mt-6 text-xs">
          <div>
            <label htmlFor="slider-underbust" className="block uppercase tracking-wider text-lh-muted mb-1">
              Underbust Measurement: <span className="font-bold text-lh-purple">{underbust} inches</span>
            </label>
            <input
              type="range"
              id="slider-underbust"
              min={26}
              max={44}
              value={underbust}
              onChange={(e) => setUnderbust(parseInt(e.target.value, 10))}
              className="w-full accent-lh-purple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
            />
          </div>

          <div>
            <label htmlFor="slider-bust" className="block uppercase tracking-wider text-lh-muted mb-1">
              Full Bust Measurement: <span className="font-bold text-lh-purple">{bust} inches</span>
            </label>
            <input
              type="range"
              id="slider-bust"
              min={28}
              max={52}
              value={bust}
              onChange={(e) => setBust(parseInt(e.target.value, 10))}
              className="w-full accent-lh-magenta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
            />
          </div>

          <div className="bg-lh-lavender p-5 border border-lh-border text-center rounded-sm">
            <span className="text-[10px] tracking-widest uppercase text-lh-muted font-bold">
              Suggested Starting Size
            </span>
            <p className="text-4xl serif-title text-lh-purple font-bold mt-1">{result.primary}</p>
            <p className="text-xs text-lh-magenta font-bold mt-2">Sister Size (Looser Band): {result.sister}</p>
            <p className="text-[11px] leading-relaxed text-lh-muted mt-4">
              Fit can vary by style and brand. Use this result as a guide, not a guaranteed fit.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
