import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Copy carried over from the original contains apostrophes in JSX text.
      "react/no-unescaped-entities": "off",
      // Original loads Google Fonts via <link> in <head>; keep identical.
      "@next/next/no-page-custom-font": "off",
    },
  },
];
