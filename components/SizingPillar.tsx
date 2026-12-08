"use client";

import { useStore } from "./StoreProvider";

export function SizingPillar() {
  const { openModal } = useStore();
  return (
    <section id="sizing-pillar" className="scroll-mt-28 bg-lh-lavender py-10 sm:py-16 border-t border-lh-border">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-6 sm:mb-10">
          <span className="text-xs uppercase tracking-[0.18em] text-lh-magenta font-bold">Find the right fit</span>
          <h2 className="text-2xl sm:text-4xl serif-title font-bold text-lh-purple mt-2">
            A Better-Fitting Bra Starts Here
          </h2>
          <p className="text-xs sm:text-sm text-lh-muted mt-2 max-w-xl mx-auto">
            A comfortable fit starts with careful measurements. Follow these steps, then use the interactive matcher
            for a starting size recommendation.
          </p>
        </div>

        <div className="bg-white p-5 sm:p-10 border border-lh-border rounded-sm shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 items-center">
            <div>
              <h3 className="serif-title text-xl sm:text-2xl font-bold text-lh-purple">1. Snug Underbust</h3>
              <p className="text-xs text-lh-muted leading-relaxed mt-1">
                Wrap a measuring tape firmly under your bust line where the bra band sits. Keep it flat and parallel to
                the floor.
              </p>

              <h3 className="serif-title text-xl sm:text-2xl font-bold text-lh-purple mt-4 sm:mt-6">
                2. Full Bust Measurement
              </h3>
              <p className="text-xs text-lh-muted leading-relaxed mt-1">
                Measure around the fullest part of your bust while breathing naturally.
              </p>

              <div className="mt-5 sm:mt-8">
                <button
                  onClick={() => openModal("size")}
                  className="w-full sm:w-auto min-h-12 px-6 py-3 bg-lh-purple text-white text-xs uppercase tracking-[0.15em] font-semibold hover:bg-lh-purpleDark transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
                >
                  Launch Interactive Calculator
                </button>
              </div>
            </div>

            <div className="hidden sm:block bg-lh-lavender/70 p-5 border border-lh-border rounded-sm">
              <h4 className="text-xs uppercase tracking-wider font-bold text-lh-purple mb-3">
                Sister Sizing Quick Chart
              </h4>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1.5 border-b border-lh-border">
                  <span className="text-lh-muted">If 34D band is tight:</span>
                  <span className="font-bold text-lh-purple">Sister Size: 36C</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-lh-border">
                  <span className="text-lh-muted">If 36C band is loose:</span>
                  <span className="font-bold text-lh-purple">Sister Size: 34D</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-lh-muted">If 38DD cup spills:</span>
                  <span className="font-bold text-lh-magenta">Cup Up: 38E</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
