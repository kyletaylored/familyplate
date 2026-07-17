import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { stringify } from "yaml";
import { generateOpenApiDocument } from "./registry";

const __dirname = dirname(fileURLToPath(import.meta.url));

const document = generateOpenApiDocument();

writeFileSync(join(__dirname, "openapi.json"), JSON.stringify(document, null, 2) + "\n");
writeFileSync(join(__dirname, "openapi.yaml"), stringify(document));

console.log("Wrote apps/server/openapi/openapi.json and openapi.yaml");
