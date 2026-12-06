module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  ignorePatterns: ['node_modules', '.expo'],
  rules: {
    '@typescript-eslint/consistent-type-imports': 'error',
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    // No hard-coded colours in screens or components. Use theme tokens.
    'no-restricted-syntax': ['error', { selector: "Literal[value=/^#[0-9a-fA-F]{3,8}$/]", message: 'Use a theme token instead of a hex colour.' }],
  },
  overrides: [
    { files: ['src/theme/**', 'src/data/**'], rules: { 'no-restricted-syntax': 'off' } },
    { files: ['**/*.spec.ts', '**/*.spec.tsx'], env: { jest: true }, rules: { '@typescript-eslint/no-explicit-any': 'off' } },
  ],
};
