# apps/site

Astro 4 + Starlight site: custom marketing landing page plus a full documentation portal.

## Structure

- `src/pages/index.astro` — custom landing page (NOT a Starlight doc, no Starlight layout wrapper)
- `src/content/docs/**` — Starlight-managed MDX documentation
- `src/components/landing/**` — landing page sections (Hero, Features, HowItWorks, SelfHostingCTA, MobileSection, SiteFooter)
- `src/components/shared/CodeBlock.astro` — shared code block component
- `astro.config.mjs` — Starlight sidebar structure + Tailwind integration

## Rules

- Every docs page needs frontmatter `title` + `description`, an intro paragraph, and (for technical pages) at least one code block
- No placeholder content — NAS guides and API reference pages must be complete and accurate
- API reference content must mirror the API endpoint table in the root PRD exactly
