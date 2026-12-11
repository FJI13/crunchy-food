import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Charte : Phosphor uniquement (Simple Icons pour les réseaux).
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["lucide-react", "lucide-react/*", "lucide"], message: "Icônes : Phosphor uniquement (@phosphor-icons/react)." },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
