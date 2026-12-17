import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      // Only the classic hook rules: the React Compiler rules forbid mutating
      // refs and Three.js objects per frame, which is how R3F is meant to work.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    // All that a mod's script has. See docs/modding-api.md.
    files: ['{mods,templates}/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { mod: 'readonly', setTimeout: 'readonly', setInterval: 'readonly' } },
  },
);
