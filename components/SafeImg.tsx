"use client";

import type { ImgHTMLAttributes } from "react";

interface SafeImgProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Placeholder shown once if the primary image fails to load (mirrors the original onerror behaviour). */
  fallback?: string;
}

/* eslint-disable @next/next/no-img-element -- remote Pexels images + user-uploaded data URLs, same as the original */
export function SafeImg({ fallback, alt = "", ...rest }: SafeImgProps) {
  return (
    <img
      alt={alt}
      {...rest}
      onError={
        fallback
          ? (e) => {
              const img = e.currentTarget;
              img.onerror = null;
              img.src = fallback;
            }
          : undefined
      }
    />
  );
}
