import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Builds one `no-restricted-imports` rule. Later blocks replace earlier ones, so each is complete. */
function forbidImports(message, forbiddenPatterns) {
  return {
    'no-restricted-imports': ['error', { patterns: [{ group: forbiddenPatterns, message }] }],
  };
}

const PRISMA_IMPORTS = ['@prisma/*', '**/generated/**'];

const backendLayerRules = [
  {
    layer: 'domain',
    message: 'domain is plain TypeScript: no NestJS, Prisma or outer layers.',
    forbidden: [
      '@nestjs/*',
      ...PRISMA_IMPORTS,
      '**/application/**',
      '**/presentation/**',
      '**/infrastructure/**',
      '**/database/**',
    ],
  },
  {
    layer: 'application',
    message: 'application depends only on domain.',
    forbidden: [...PRISMA_IMPORTS, '**/presentation/**', '**/infrastructure/**', '**/database/**'],
  },
  {
    layer: 'presentation',
    message: 'presentation never touches storage.',
    forbidden: [...PRISMA_IMPORTS, '**/infrastructure/**', '**/database/**'],
  },
  {
    layer: 'infrastructure',
    message: 'infrastructure depends only on domain.',
    forbidden: ['**/application/**', '**/presentation/**'],
  },
].map(({ layer, message, forbidden }) => ({
  files: [`apps/backend/src/**/${layer}/**/*.ts`],
  rules: forbidImports(message, forbidden),
}));

// Ordered from the top layer to the bottom one.
const FRONTEND_LAYERS = ['app', 'pages', 'features', 'entities', 'services', 'shared'];
const LAYERS_WITH_ISOLATED_SLICES = ['pages', 'features', 'entities'];

const frontendLayerRules = FRONTEND_LAYERS.map((layer, position) => {
  const layersAbove = FRONTEND_LAYERS.slice(0, position);
  const forbiddenLayers = LAYERS_WITH_ISOLATED_SLICES.includes(layer)
    ? [...layersAbove, layer]
    : layersAbove;
  const forbidden = forbiddenLayers.flatMap((name) => [`@/${name}/**`, `**/../${name}/**`]);
  if (layer !== 'services') forbidden.push('axios');

  return {
    files: [`apps/frontend/src/${layer}/**/*.{ts,tsx}`],
    rules: forbidden.length
      ? forbidImports('Imports go downwards only; axios is used in services only.', forbidden)
      : {},
  };
});

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/src/generated/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { languageOptions: { globals: globals.node } },
  {
    files: ['apps/frontend/{src,test}/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
  },
  { files: ['apps/frontend/{src,test}/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  ...backendLayerRules,
  ...frontendLayerRules,
);
