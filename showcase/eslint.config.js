import { configPkg } from '@adonisjs/eslint-config'

export default configPkg(
  {
    ignores: ['components/**', 'screenshots/**', 'test-results/**', 'playwright-report/**'],
  },
  {
    // page.evaluate() callbacks run in the browser and conventionally reuse the argument names
    files: ['e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/no-shadow': 'off',
      '@unicorn/no-await-expression-member': 'off',
    },
  }
)
