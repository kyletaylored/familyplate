import fs from 'fs'
import path from 'path'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { CloudflareContext } from '@opennextjs/cloudflare'
import type { GetPlatformProxyOptions } from 'wrangler'
import type { Plugin } from 'payload'
import { authjsPlugin } from 'payload-authjs'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { FamilyMembers } from './collections/FamilyMembers'
import { Recipes } from './collections/Recipes'
import { RecipeComponents } from './collections/RecipeComponents'
import { Ingredients } from './collections/Ingredients'
import { IngredientCatalog } from './collections/IngredientCatalog'
import { MealPlans } from './collections/MealPlans'
import { MealPlanEntries } from './collections/MealPlanEntries'
import { MealRatings } from './collections/MealRatings'
import { MemberAvoidances } from './collections/MemberAvoidances'
import { KidsPicks } from './collections/KidsPicks'
import { HouseholdSettings } from './globals/HouseholdSettings'
import { Integrations } from './globals/Integrations'
import { shoppingListEndpoint } from './endpoints/shoppingList'
import { factoryResetEndpoint } from './endpoints/factoryReset'
import { testEmailEndpoint } from './endpoints/testEmail'
import { authConfig } from './auth.config'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const realpath = (value: string) => (fs.existsSync(value) ? fs.realpathSync(value) : undefined)

const isCLI = process.argv.some((value) => realpath(value)?.endsWith(path.join('payload', 'bin.js')))
const isProduction = process.env.NODE_ENV === 'production'

// Self-hosted Docker (regular SQLite file, local-disk uploads) is the
// primary, fully-tested deployment target — see
// apps/site/src/content/docs/reference/cms-framework-evaluation.md. Cloudflare
// (D1 + R2) is opt-in via PAYLOAD_DEPLOYMENT_TARGET, not the default, since it
// needs a different adapter with a known upstream delete-operation bug in
// production Workers.
const isCloudflare = process.env.PAYLOAD_DEPLOYMENT_TARGET === 'cloudflare'

const createLog =
  (level: string, fn: typeof console.log) => (objOrMsg: object | string, msg?: string) => {
    if (typeof objOrMsg === 'string') {
      fn(JSON.stringify({ level, msg: objOrMsg }))
    } else {
      fn(JSON.stringify({ level, ...objOrMsg, msg: msg ?? (objOrMsg as { msg?: string }).msg }))
    }
  }

const cloudflareLogger = {
  level: process.env.PAYLOAD_LOG_LEVEL || 'info',
  trace: createLog('trace', console.debug),
  debug: createLog('debug', console.debug),
  info: createLog('info', console.log),
  warn: createLog('warn', console.warn),
  error: createLog('error', console.error),
  fatal: createLog('fatal', console.error),
  silent: () => {},
} as any // Use PayloadLogger type when it's exported

async function buildDbAndPlugins() {
  if (isCloudflare) {
    const { sqliteD1Adapter } = await import('@payloadcms/db-d1-sqlite')
    const { r2Storage } = await import('@payloadcms/storage-r2')
    const { getCloudflareContext } = await import('@opennextjs/cloudflare')

    const cloudflare =
      isCLI || !isProduction
        ? await getCloudflareContextFromWrangler()
        : await getCloudflareContext({ async: true })

    return {
      db: sqliteD1Adapter({ binding: cloudflare.env.D1 }),
      plugins: [r2Storage({ bucket: cloudflare.env.R2, collections: { media: true } })] as Plugin[],
      logger: (isProduction ? cloudflareLogger : undefined) as any,
    }
  }

  const { sqliteAdapter } = await import('@payloadcms/db-sqlite')
  const databasePath = process.env.DATABASE_PATH ?? './data/cms.db'
  fs.mkdirSync(path.dirname(databasePath), { recursive: true })

  return {
    // No storage plugin — Payload's default local-disk upload handling
    // already matches this project's existing "write next to the SQLite
    // file" convention (see the current apps/server's lib/images/uploads.ts).
    //
    // push (default true) is what creates tables on a fresh/empty dev
    // database, not just reconciles drift — don't disable it globally. It
    // can get stuck needing an interactive prompt when a schema-changing
    // edit is ambiguous against EXISTING incompatible data (hit once during
    // this project's auth rewrite); the fix for that is a one-time manual
    // schema reconciliation (or wiping the dev DB and letting push recreate
    // it), not turning push off.
    db: sqliteAdapter({ client: { url: `file:${path.resolve(databasePath)}` } }),
    plugins: [] as Plugin[],
    logger: undefined as any,
  }
}

const { db, plugins, logger } = await buildDbAndPlugins()

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Media,
    FamilyMembers,
    Recipes,
    RecipeComponents,
    Ingredients,
    IngredientCatalog,
    MealPlans,
    MealPlanEntries,
    MealRatings,
    MemberAvoidances,
    KidsPicks,
  ],
  globals: [HouseholdSettings, Integrations],
  endpoints: [shoppingListEndpoint, factoryResetEndpoint, testEmailEndpoint],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db,
  logger,
  plugins: [
    ...plugins,
    authjsPlugin({
      authjsConfig: authConfig,
      // Payload's own native local strategy (email/username + password)
      // stays ON — it's the primary login path for local/homelab use (gives
      // us the built-in "create first user" bootstrap UI and a real
      // password login on /admin). NextAuth/payload-authjs is layered
      // alongside it purely for Google OAuth (sign-in + calendar linking),
      // not as a replacement.
      enableLocalStrategy: true,
      // The plugin auto-adds a sign-in button on /admin's login screen for
      // every OAuth/OIDC provider in authConfig.providers, with no
      // per-provider filter — that's what produced the "Sign in with Google
      // Calendar" button (calendar linking was never meant to be a login
      // option). Suppress it entirely; /admin uses Payload's native
      // email/username + password form instead.
      components: { SignInButton: false },
    }),
  ],
})

// Adapted from https://github.com/opennextjs/opennextjs-cloudflare/blob/d00b3a13e42e65aad76fba41774815726422cc39/packages/cloudflare/src/api/cloudflare-context.ts#L328C36-L328C46
function getCloudflareContextFromWrangler(): Promise<CloudflareContext> {
  return import(/* webpackIgnore: true */ `${'__wrangler'.replaceAll('_', '')}`).then(
    ({ getPlatformProxy }) =>
      getPlatformProxy({
        environment: process.env.CLOUDFLARE_ENV,
        remoteBindings: isProduction,
      } satisfies GetPlatformProxyOptions),
  )
}
