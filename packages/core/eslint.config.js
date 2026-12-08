import { configPkg } from '@adonisjs/eslint-config'

export default configPkg(
  {
    ignores: ['tests/.views/**', 'tests/.tmp/**', 'registry/**', 'stubs/**'],
  },
  {
    rules: {
      // `value == null` is the idiomatic "null or undefined" check
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },
  {
    // custom element modules are named after their tag (kore-field-tools → field-tools.ts)
    files: ['client/elements/**/*.ts'],
    rules: { '@unicorn/filename-case': 'off' },
  },
  {
    files: ['tests/**/*.ts'],
    rules: { '@unicorn/no-await-expression-member': 'off' },
  }
)
