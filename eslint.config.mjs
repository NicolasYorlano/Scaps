// @ts-check
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';

// Los imports que una carpeta del front no puede hacer.
const PARENT = { regex: '^\\.\\.', message: 'Fuera de la misma carpeta se importa con @/.' };
const THREE = { regex: '^(three|three-stdlib|@react-three)(/|$)', message: 'three va solo en components/viewer: en otro lado, cae en el JS principal.' };

/** @param {string} folders */
const forbid = (folders) => ({ regex: `^@/(${folders})/`, message: 'Esta carpeta no importa de ahí: ver Estructura en el README.' });
const PANEL = '(components|hooks|lib)/panel';
const OTHER_THEMES = 'stores|components/(?!(ui|icons)/)[^/]+|(hooks|lib)/[^/]+';

/**
 * @param {string} folder
 * @param {{ regex: string, message: string }[]} patterns
 * @returns {import('eslint').Linter.Config}
 */
const importRule = (folder, ...patterns) => ({
  files: [`apps/web/src/${folder}/*.{ts,tsx}`],
  rules: { 'no-restricted-imports': ['error', { patterns: [PARENT, ...patterns] }] },
});

export default tseslint.config(
  // Lo que no se lintea en ningún workspace.
  {
    ignores: ['**/dist/**', '**/coverage/**'],
  },

  // Base compartida: aplica al TypeScript de todo el monorepo.
  // projectService encuentra el tsconfig de cada workspace y habilita
  // las reglas que necesitan información de tipos.
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommendedTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Frontend: navegador + reglas de React.
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // Quién importa a quién en el front (README, sección Estructura). Si dos renglones
  // alcanzan al mismo archivo vale solo el último: cada uno lleva su lista entera.
  importRule('**', THREE),
  importRule('{lib,stores}/**', THREE, forbid('pages|components|hooks|lib/panel')),
  importRule('lib/panel/**', THREE, forbid('pages|components|hooks')),
  importRule('hooks/**', THREE, forbid('pages|components|(hooks|lib)/panel')),
  importRule('hooks/panel/**', THREE, forbid('pages|components')),
  importRule('components/**', THREE, forbid(`pages|${PANEL}`)),
  importRule('components/panel/**', THREE, forbid('pages')),
  importRule('components/viewer/**', forbid(`pages|${PANEL}`)),
  importRule('components/{ui,icons}/**', THREE, forbid(`pages|${OTHER_THEMES}`)),

  // Un archivo así de largo suele tener varias cosas adentro: es un aviso, no frena.
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    rules: { 'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }] },
  },

  // Backend: Node + globals de Jest para los tests.
  {
    files: ['apps/api/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
    },
  },

  // Apaga las reglas de ESLint que chocarían con Prettier,
  // para que el formato lo maneje solo Prettier.
  eslintConfigPrettier,
);
