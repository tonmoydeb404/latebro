import { config } from "@workspace/eslint-config/react-internal"

/**
 * The tools were migrated from a project that was never linted. Keep the
 * correctness rules visible as warnings (fix them as tools are touched) and
 * turn off purely stylistic ones.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export default [
  ...config,
  {
    rules: {
      "react/no-unescaped-entities": "off",
      "no-irregular-whitespace": "off",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/use-memo": "warn",
    },
  },
]
