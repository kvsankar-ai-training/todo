// Generates the frontend's API artifacts from the backend OpenAPI contract:
//   - src/generated/openapi.json   a verbatim copy of the contract (used at
//                                  runtime by Ajv to validate responses)
//   - src/generated/api-types.ts   TypeScript types derived from the contract
//
// Run `node scripts/gen-api.mjs` to (re)generate, or with `--check` to fail
// when the committed output is stale (used by pre-commit / CI).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import openapiTS, { astToString } from "openapi-typescript";

const here = dirname(fileURLToPath(import.meta.url));
const specSrc = resolve(here, "../../backend/openapi.json");
const genDir = resolve(here, "../src/generated");
const specOut = resolve(genDir, "openapi.json");
const typesOut = resolve(genDir, "api-types.ts");

const check = process.argv.includes("--check");

// Copy the contract verbatim so the runtime validator sees the exact bytes.
const specText = readFileSync(specSrc, "utf8");

const header =
  "// AUTO-GENERATED from backend/openapi.json by `npm run gen:api`. Do not edit.\n\n";
const ast = await openapiTS(JSON.parse(specText));
const typesText = header + astToString(ast);

if (check) {
  const stale = [];
  if (!existsSync(specOut) || readFileSync(specOut, "utf8") !== specText) {
    stale.push("openapi.json");
  }
  if (!existsSync(typesOut) || readFileSync(typesOut, "utf8") !== typesText) {
    stale.push("api-types.ts");
  }
  if (stale.length > 0) {
    console.error(
      `Frontend API artifacts are out of date (${stale.join(", ")}). ` +
        "Regenerate with: npm run gen:api",
    );
    process.exit(1);
  }
  process.exit(0);
}

mkdirSync(genDir, { recursive: true });
writeFileSync(specOut, specText);
writeFileSync(typesOut, typesText);
console.log("Generated src/generated/openapi.json and src/generated/api-types.ts");
