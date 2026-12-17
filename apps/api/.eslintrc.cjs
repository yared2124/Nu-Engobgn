module.exports = {
  extends: [require.resolve('@nu/config/eslint.base.cjs')],
  env: { node: true, jest: true },
  ignorePatterns: ['dist', 'node_modules'],
  rules: {
    // NestJS DI relies on emitDecoratorMetadata, which needs value imports for constructor-injected classes.
    '@typescript-eslint/consistent-type-imports': 'off',
  },
};
