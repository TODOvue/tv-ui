import js from '@eslint/js';
import parser from '@typescript-eslint/parser';
import vue from 'eslint-plugin-vue';

const globals = Object.fromEntries(
  [
    'console',
    'process',
    'Buffer',
    'URL',
    'fetch',
    'AbortSignal',
    'window',
    'document',
    'history',
    'getComputedStyle',
  ].map((name) => [name, 'readonly'])
);

export default [
  { ignores: ['dist/**', 'dist-demo/**', '**/*.local/**', 'src/generated-catalog.js'] },
  js.configs.recommended,
  ...vue.configs['flat/essential'],
  { languageOptions: { globals } },
  {
    files: ['tests/consumers/App.vue'],
    languageOptions: { globals: { ref: 'readonly', useAlert: 'readonly' } },
  },
  {
    files: ['**/*.ts'],
    languageOptions: { parser },
    rules: { 'no-undef': 'off', 'no-unused-vars': 'off' },
  },
  {
    files: ['src/views/Home.vue', 'src/docs/[[]slug].vue'],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
];
