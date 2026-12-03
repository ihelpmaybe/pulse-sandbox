import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules", "scripts"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/preserve-manual-memoization": "off",
      // Node files export make* factories alongside components — intentional.
      "react-refresh/only-export-components": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-unused-expressions": [
        "error",
        { allowShortCircuit: true, allowTernary: true },
      ],
      "no-useless-assignment": "off",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-expect-error": "allow-with-description",
          "ts-ignore": true,
          "ts-nocheck": true,
          "minimumDescriptionLength": 8,
        },
      ],
    },
  },
  {
    files: ["src/{chain,desk,lab,ui,wallet,trezor}/**/*.{ts,tsx}", "src/*Node.tsx"],
    ignores: [
      "**/Tape*.tsx",
      "src/lab/signDeskTx.ts",
      "src/lab/anvilSimBroadcast.ts",
      "src/wallet/signInjected.ts",
      "src/trezor/signEthereumTx.ts",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/^(eth_sendTransaction|eth_sendRawTransaction|eth_signTypedData(_v[134])?|personal_sign|eth_sign)$/]",
          message: "Submit desk writes through the reviewed clear-sign transaction path.",
        },
        {
          selector: "CallExpression:matches([callee.name=/^(sendTransaction|sendRawTransaction|writeContract|signTypedData|signAndBroadcastLegacy|signAndBroadcastInjected|anvilSimBroadcast)$/], [callee.property.name=/^(sendTransaction|sendRawTransaction|writeContract|signTypedData|signAndBroadcastLegacy|signAndBroadcastInjected|anvilSimBroadcast)$/])",
          message: "Use the shared desk signer so the transaction is checked against its preview.",
        },
      ],
    },
  },
);
