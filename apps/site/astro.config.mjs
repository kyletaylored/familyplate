import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import tailwindcss from "@tailwindcss/vite";

// GitHub Pages serves a project repo (not a <user>.github.io repo) under
// /<repo-name>/, so the site needs `base` set for links and assets to
// resolve correctly once deployed. `site` is intentionally left unset —
// setting it activates Starlight's bundled @astrojs/sitemap integration,
// which currently throws on this project's custom (non-Starlight) landing
// page at src/pages/index.astro. Not worth carrying a broken build for a
// sitemap the PRD never asked for.
// Landing page components manually concatenate `${base}some/path/` (see
// src/components/landing/*.astro), so the trailing slash must always be
// present regardless of how it arrives from the environment.
const rawBase = process.env.SITE_BASE ?? "/familyplate/";
const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

export default defineConfig({
  base,
  integrations: [
    starlight({
      title: "🏡 Home CMS",
      description: "Self-hosted family hub — planning, calendar, and more",
      favicon: "/favicon.svg",
      social: [
        { icon: 'github', label: 'GitHub', href: "https://github.com/kyletaylored/familyplate" }
      ],
      customCss: ["./src/styles/custom.css"],
      sidebar: [
        {
          label: "Getting Started",
          items: [
            { label: "Introduction", slug: "getting-started/introduction" },
            { label: "Requirements", slug: "getting-started/requirements" },
            { label: "Quick Start", slug: "getting-started/quick-start" },
          ],
        },
        {
          label: "Self-Hosting",
          items: [
            { label: "Docker Compose", slug: "self-hosting/docker-compose" },
            { label: "Manual Install", slug: "self-hosting/manual" },
            { label: "Synology NAS", slug: "self-hosting/synology" },
            { label: "Unraid", slug: "self-hosting/unraid" },
            { label: "TrueNAS SCALE", slug: "self-hosting/truenas-scale" },
            { label: "Observability", slug: "self-hosting/observability" },
          ],
        },
        {
          label: "Mobile App",
          items: [
            { label: "Connecting", slug: "mobile-app/connecting" },
            { label: "iOS", slug: "mobile-app/ios" },
            { label: "Android", slug: "mobile-app/android" },
          ],
        },
        { label: "Features", items: [{ autogenerate: { directory: "features" } }] },
        { label: "API Reference", items: [{ autogenerate: { directory: "api" } }] },
        { label: "Reference", items: [{ autogenerate: { directory: "reference" } }] },
      ],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
