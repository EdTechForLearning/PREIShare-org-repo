// ESLint flat config. Used by `npm run lint` locally and in .github/workflows/pr-ci.yml.
// Kept small on purpose: the recommended rules for JavaScript and TypeScript, nothing type-aware.
// Type errors are the job of `npm run typecheck`, not of lint.
import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    // Build output, generated files and the intentional-error fixture
    // (src/fixtures/invalid-listings.errors.ts is meant to be wrong, see tsconfig.json).
    ignores: [
      'node_modules',
      'dist',
      '.output',
      '.nitro',
      '.tanstack',
      'src/routeTree.gen.ts',
      'src/fixtures/invalid-listings.errors.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
)
