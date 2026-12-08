"use client";

import { Icon } from "./Icon";
import { useStore } from "./StoreProvider";

export function Toast() {
  const { toast } = useStore();
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-5 right-5 z-50 transform ${
        toast.visible ? "" : "translate-y-[-160%]"
      } transition-transform duration-300 bg-lh-plum text-white px-5 py-3.5 border-l-4 border-lh-magenta shadow-2xl flex items-center gap-3 text-xs tracking-wider uppercase rounded-xs`}
    >
      <Icon name="check-circle-2" className="w-4 h-4 text-lh-magenta" />
      <span>{toast.message}</span>
    </div>
  );
}
