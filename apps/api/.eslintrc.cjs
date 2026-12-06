module.exports = {
  extends: [require.resolve('@nu/config/eslint.base.cjs')],
  env: { node: true, jest: true },
  ignorePatterns: ['dist', 'node_modules'],
};
