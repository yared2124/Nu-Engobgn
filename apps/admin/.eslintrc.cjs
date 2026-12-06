module.exports = {
  extends: [require.resolve('@nu/config/eslint.base.cjs')],
  parser: require.resolve('@typescript-eslint/parser'),
  env: { browser: true, node: true, es2022: true },
  ignorePatterns: ['.next', 'out', 'node_modules', 'next-env.d.ts'],
  rules: {
    // DS-01: keep hex colour definitions centralised in src/theme/ and tailwind.config.ts
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
        message: 'Use a theme token from src/theme/colors.ts instead of a hard-coded hex colour.',
      },
    ],
  },
  overrides: [{ files: ['src/theme/**'], rules: { 'no-restricted-syntax': 'off' } }],
};

