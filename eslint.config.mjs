import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["coverage/**", "dist/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // tsc checks undefined names in these files, with the DOM and Node.js types.
  { rules: { "no-undef": "off" } },
  { rules: { complexity: ["error", 16] } },
);
