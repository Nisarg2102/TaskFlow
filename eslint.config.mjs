import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/.next/**',
      '**/.next-demo/**',
      '**/node_modules/**',
      'packages/database/src/generated/**',
    ],
  },
  ...tseslint.configs.recommended,
);
