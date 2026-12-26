// @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'
import convexPlugin from '@convex-dev/eslint-plugin'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  {
    ignores: [
      '**/dist/**',
      '**/.wrangler/**',
      '**/.tanstack/**',
      '**/.convex/**',
      '**/src/generated/**',
      '**/convex/_generated/**',
      '**/*.gen.ts',
    ],
  },

  ...tanstackConfig,
  ...convexPlugin.configs.recommended,

  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-shadow': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',

      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/require-await': 'error',

      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      '@typescript-eslint/prefer-nullish-coalescing': [
        'error',
        { ignorePrimitives: { string: true, boolean: true } },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
    },
  },

  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      'react-hooks/exhaustive-deps': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "ImportDeclaration[source.value='@phosphor-icons/react'] ImportSpecifier:not([imported.name=/Icon$/])",
          message: 'Import the Phosphor icon with the `Icon` suffix.',
        },
        {
          selector:
            "JSXOpeningElement[name.name=/Icon$/]:not(:has(> JSXAttribute[name.name='weight']))",
          message:
            'Set a `weight` on Phosphor icons: `fill` for objects, `bold` for signs.',
        },
      ],
    },
  },

  {
    files: ['convex/**/*.ts'],
    rules: {
      '@convex-dev/no-filter-in-query': 'error',
      '@convex-dev/no-time-or-random-in-queries': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'CallExpression[callee.name=/^(internal)?(query|mutation|action|Query|Mutation|Action)$/] > ObjectExpression:not(:has(> Property[key.name="returns"]))',
          message: 'Declare a `returns` validator on every Convex function.',
        },
      ],
    },
  },
]
