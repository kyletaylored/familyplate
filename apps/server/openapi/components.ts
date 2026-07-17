import { z } from "zod";
import * as Shared from "@home-cms/shared";
import { registry } from "./common";

// Registers every Zod schema exported from @home-cms/shared as a named
// OpenAPI component, keyed by its export name with the trailing "Schema"
// dropped (e.g. `FamilyMemberSchema` -> component "FamilyMember"). Path files
// pull from `Schemas` instead of importing from @home-cms/shared directly so
// every reference in the generated spec is a $ref to one shared definition,
// never an inlined duplicate — and so a schema only needs registering once
// even though several domains (recipes, meal-plans, kids-picks) reuse it.
//
// ApiResponseSchema/PaginatedSchema are generic factories, not schemas
// themselves, so they're excluded and handled by common.ts's `envelope()`
// instead.
const EXCLUDED = new Set(["ApiResponseSchema", "PaginatedSchema"]);

const entries = Object.entries(Shared).filter(
  ([name, value]) => name.endsWith("Schema") && !EXCLUDED.has(name) && value instanceof z.ZodType,
) as Array<[string, z.ZodType]>;

// Preserves each schema's specific Zod type (ZodObject, ZodDiscriminatedUnion,
// ...) keyed by its trimmed name, so path files can call `.extend()`/`.omit()`
// on e.g. `Schemas.FamilyMember` and have it type-check — a plain
// `Record<string, z.ZodType>` would erase that to the generic base type.
type StripSchemaSuffix<K extends string> = K extends `${infer Name}Schema` ? Name : never;
type ExcludedExports = "ApiResponseSchema" | "PaginatedSchema";
type SchemaExports = {
  [K in keyof typeof Shared as K extends ExcludedExports
    ? never
    : StripSchemaSuffix<K & string>]: (typeof Shared)[K];
};

export const Schemas = Object.fromEntries(
  entries.map(([name, schema]) => {
    const componentName = name.replace(/Schema$/, "");
    return [componentName, registry.register(componentName, schema)];
  }),
) as SchemaExports;
