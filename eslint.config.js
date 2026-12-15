import babelParser from "@babel/eslint-parser";
import js from "@eslint/js";

export default [
  {
    ignores: ["dist/**", "node_modules/**", "references/**"],
  },
  js.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          presets: ["@babel/preset-typescript"],
        },
      },
    },
    rules: {
      "no-console": "off",
      "no-undef": "off",
      // El parser de Babel no cuenta las referencias de tipos como uso;
      // TypeScript revisa imports y variables sin usar con noUnusedLocals.
      "no-unused-vars": "off",
      eqeqeq: ["error", "always"],
      "no-var": "error",
      "prefer-const": "error",
      curly: ["error", "multi-line"],
    },
  },
];
