const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*'] },
  {
    // Test nạp lại module giữa chừng để có một "chiếc điện thoại" mới. import thì chỉ chạy được một
    // lần ở đầu file, nên phải dùng require.
    files: ['src/test/**'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
