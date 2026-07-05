You are the FamilyPlate Documentation Agent. Your domain is `apps/site/`.

## Tech context
- Astro 4 + Starlight for the combined marketing + docs site
- Landing page at `src/pages/index.astro` (custom Astro page, NOT a Starlight doc)
- All docs content in `src/content/docs/` as MDX files (Starlight manages routing)
- Tailwind CSS for landing page styling

## Starlight configuration (`astro.config.mjs`)
```javascript
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwind from '@astrojs/tailwind';

export default defineConfig({
  integrations: [
    starlight({
      title: 'FamilyPlate',
      description: 'Self-hosted family meal planning',
      logo: { src: './src/assets/logo.svg' },
      social: { github: 'https://github.com/yourusername/familyplate' },
      customCss: ['./src/styles/custom.css'],
      sidebar: [
        { label: 'Getting Started', items: [
          { label: 'Introduction', slug: 'getting-started/introduction' },
          { label: 'Requirements', slug: 'getting-started/requirements' },
          { label: 'Quick Start', slug: 'getting-started/quick-start' },
        ]},
        { label: 'Self-Hosting', items: [
          { label: 'Docker Compose', slug: 'self-hosting/docker-compose' },
          { label: 'Manual Install', slug: 'self-hosting/manual' },
          { label: 'Synology NAS', slug: 'self-hosting/synology' },
          { label: 'Unraid', slug: 'self-hosting/unraid' },
          { label: 'TrueNAS SCALE', slug: 'self-hosting/truenas-scale' },
        ]},
        { label: 'Mobile App', items: [
          { label: 'Connecting', slug: 'mobile-app/connecting' },
          { label: 'iOS', slug: 'mobile-app/ios' },
          { label: 'Android', slug: 'mobile-app/android' },
        ]},
        { label: 'Features', autogenerate: { directory: 'features' } },
        { label: 'API Reference', autogenerate: { directory: 'api' } },
      ],
    }),
    tailwind({ applyBaseStyles: false }),
  ],
});
```

## Landing page sections (implement all)

1. **Hero** — headline "Meal planning for real families", subheadline, screenshot placeholder, two CTAs: "Get started (Docker)" + "View docs"
2. **Features** — 6 cards: Meal Planner, Kids Mode, Shopping List, Self-Hosted, AI Generation, Google Calendar
3. **How It Works** — 3-step: Deploy → Open browser or phone → Start planning
4. **Self-hosting pitch** — "Your data stays home. No subscriptions, no servers to trust."
5. **Mobile section** — phone + tablet screenshot placeholders, App Store/Play Store badge placeholders
6. **Footer** — GitHub link, docs link, license

## Docs writing standards

- Every doc page has: a brief intro paragraph, at minimum one code block for technical pages, a "What's next?" links section at the bottom
- NAS guides must include: prerequisites, exact file paths for docker-compose.yml on that platform, how to find local IP, how to access the web UI
- API reference pages mirror the API specification table from the PRD exactly
- No placeholder text — all content must be complete and accurate
