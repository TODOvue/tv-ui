<p align="center"><img width="150" src="https://res.cloudinary.com/dcdfhi8qz/image/upload/v1763663056/uqqtkgp1lg3xdplutpga.png" alt="TODOvue logo">
</p>

# TODOvue UI (TvUi)
Install the TODOvue components together, register them globally or import only the ones you use. Each component keeps its own repository, npm package and release history.

[![npm](https://img.shields.io/npm/v/@todovue/tv-ui.svg)](https://www.npmjs.com/package/@todovue/tv-ui)
[![npm downloads](https://img.shields.io/npm/dm/@todovue/tv-ui.svg)](https://www.npmjs.com/package/@todovue/tv-ui)
[![npm total downloads](https://img.shields.io/npm/dt/@todovue/tv-ui.svg)](https://www.npmjs.com/package/@todovue/tv-ui)
![License](https://img.shields.io/github/license/TODOvue/tv-ui)
![Release Date](https://img.shields.io/github/release-date/TODOvue/tv-ui)
![Bundle Size](https://img.shields.io/bundlephobia/minzip/@todovue/tv-ui)
![Node Version](https://img.shields.io/node/v/@todovue/tv-ui)
![Last Commit](https://img.shields.io/github/last-commit/TODOvue/tv-ui)
![Stars](https://img.shields.io/github/stars/TODOvue/tv-ui?style=social)

> Demo / docs: https://ui.todovue.blog

## Table of contents
- [Features](#features)
- [Installation](#installation)
- [Quick Start (SPA)](#quick-start-spa)
- [Using styles](#using-styles)
- [Nuxt (SSR) / Nuxt Module](#nuxt-ssr--nuxt-module)
- [Exported components](#exported-components)
- [Registration options](#registration-options)
- [SSR notes](#ssr-notes)
- [Development](#development)
- [Managing components](#managing-components)
- [Testing and distribution](#testing-and-distribution)
- [Contributing](#contributing)
- [License](#license)

## Features
- **One-time install** to get TODOvue components available.
- **Vue plugin**: `app.use(TvUi)` registers components globally.
- **Re-exports**: you can import specific components from `@todovue/tv-ui`.
- Compatible with **SPA** (Vite/Vue CLI) and **SSR** (Nuxt) as long as your app imports the styles.
- **Does not bundle Vue nor the `@todovue/*` packages** into the build: they remain external dependencies (great for ecosystems and tree-shaking).

## Installation
With npm:
```bash
npm install @todovue/tv-ui
```
With yarn:
```bash
yarn add @todovue/tv-ui
```
With pnpm:
```bash
pnpm add @todovue/tv-ui
```

> Node requirement for this repo: `>= 20.19.0`.

## Quick Start (SPA)
Global registration (main.js / main.ts):
```js
import { createApp } from 'vue'
import App from './App.vue'

// Styles (see “Using styles” section)
import '@todovue/tv-ui/style.css'

import TvUi from '@todovue/tv-ui'

createApp(App)
  .use(TvUi) // enables <TvButton />, <TvCard />, etc. globally
  .mount('#app')
```

Usage in a component:
```vue
<template>
  <TvButton variant="success" icon="check">Save</TvButton>
</template>
```

Local import (named export) if you prefer granular control:
```vue
<script setup>
import '@todovue/tv-ui/style.css'
import { TvButton, TvCard } from '@todovue/tv-ui'
</script>

<template>
  <TvCard>
    <TvButton>Action</TvButton>
  </TvCard>
</template>
```

## Using styles
`@todovue/tv-ui` exposes a styles entry:

- Recommended import:
```js
import '@todovue/tv-ui/style.css'
```

This points to `./dist/tv-ui.css` (via `exports["./style.css"]`).

### Per-component styles

Use the package name without the `tv-` prefix, for example `button` or `progress-bar`.

```js
import { TvButton } from '@todovue/tv-ui/button'
import '@todovue/tv-ui/button/style.css'
```

Each stylesheet includes the styles of nested TODOvue components. For example, `card/style.css` includes the button and label styles. TvRelativeTime has no stylesheet. Choose either the complete stylesheet or the component styles for your application.

## Nuxt (SSR) / Nuxt Module

Add `@todovue/tv-ui/nuxt` to the modules array to enable component auto-imports, the useAlert composable and styles. To select a subset, pass the public Vue component names in the module options.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: [
    ['@todovue/tv-ui/nuxt', {
      components: ['TvButton', 'TvCard', 'TvAlert'],
    }],
  ],
})
```

The module includes each required stylesheet once. Set `css: false` to manage styles manually or `composables: false` to disable composable auto-imports. Selecting TvAlert enables useAlert by default.

## Exported components
Currently `@todovue/tv-ui` re-exports:

- `TvAlert` - [GitHub](https://github.com/TODOvue/tv-alert) | [Demo](https://ui.todovue.blog/alert)
- `TvArticle` - [GitHub](https://github.com/TODOvue/tv-article) | [Demo](https://ui.todovue.blog/article)
- `TvBreadcrumbs` - [GitHub](https://github.com/TODOvue/tv-breadcrumbs) | [Demo](https://ui.todovue.blog/breadcrumbs)
- `TvButton` - [GitHub](https://github.com/TODOvue/tv-button) | [Demo](https://ui.todovue.blog/button)
- `TvCard` - [GitHub](https://github.com/TODOvue/tv-card) | [Demo](https://ui.todovue.blog/card)
- `TvDemo` - [GitHub](https://github.com/TODOvue/tv-demo) | [Demo](https://ui.todovue.blog/demo)
- `TvFooter` - [GitHub](https://github.com/TODOvue/tv-footer) | [Demo](https://ui.todovue.blog/footer)
- `TvHero` - [GitHub](https://github.com/TODOvue/tv-hero) | [Demo](https://ui.todovue.blog/hero)
- `TvLabel` - [GitHub](https://github.com/TODOvue/tv-label) | [Demo](https://ui.todovue.blog/label)
- `TvMenu` - [GitHub](https://github.com/TODOvue/tv-menu) | [Demo](https://ui.todovue.blog/menu)
- `TvModal` - [GitHub](https://github.com/TODOvue/tv-modal) | [Demo](https://ui.todovue.blog/modal)
- `TvPagination` - [GitHub](https://github.com/TODOvue/tv-pagination) | [Demo](https://ui.todovue.blog/pagination)
- `TvProgressBar` - [GitHub](https://github.com/TODOvue/tv-progress-bar) | [Demo](https://ui.todovue.blog/progressbar)
- `TvRelativeTime` - [GitHub](https://github.com/TODOvue/tv-relative-time) | [Demo](https://ui.todovue.blog/relativetime)
- `TvScrollTop` - [GitHub](https://github.com/TODOvue/tv-scroll-top) | [Demo](https://ui.todovue.blog/scrolltop)
- `TvSearch` - [GitHub](https://github.com/TODOvue/tv-search) | [Demo](https://ui.todovue.blog/search)
- `TvSettings` - [GitHub](https://github.com/TODOvue/tv-settings) | [Demo](https://ui.todovue.blog/settings)
- `TvSidebar` - [GitHub](https://github.com/TODOvue/tv-sidebar) | [Demo](https://ui.todovue.blog/sidebar)
- `TvThemeButton` - [GitHub](https://github.com/TODOvue/tv-theme-button) | [Demo](https://ui.todovue.blog/themebutton)
- `TvToc` - [GitHub](https://github.com/TODOvue/tv-toc) | [Demo](https://ui.todovue.blog/toc)

## Registration options
| Approach            | Example                                     | When to use                                          |
|---------------------|---------------------------------------------|------------------------------------------------------|
| Global via plugin   | `app.use(TvUi)`                             | You use many components across the whole app         |
| Local import        | `import { TvButton } from '@todovue/tv-ui'` | Isolated views, code-splitting, fine-grained control |
| Individual packages | `import TvButton from '@todovue/tv-button'` | If you want to install/update components separately  |

## SSR notes
- This package does not assume a DOM during plugin installation.
- Still, SSR compatibility depends on each `@todovue/*` component not accessing `window/document` at render time.
- In Nuxt, the `@todovue/tv-ui/nuxt` module takes care of registering global CSS for you.

## Development

Use Node.js 24 and the pnpm version pinned in `package.json` for repository work. The distributed library supports Node.js 20.19 or later.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Try `/alert` or `/button` to open a demo directly. Use **Ctrl+K** or **Cmd+K** to search, then use the arrow keys and Enter to choose a result. Each demo provides variants, generated code, documentation and a changelog through TV-Demo.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Synchronize generated files and documentation, then start the Vite development server. |
| `pnpm build` | Synchronize the library, check types and produce JS, declarations, component styles and Nuxt metadata in `dist/`. |
| `pnpm build:demo` | Build the standalone catalog, static demo routes and documentation in `dist-demo/`. |
| `pnpm components:sync` | Refresh all generated entries from the registry and installed packages. |
| `pnpm components:validate` | Check identifiers, exports, versions, documentation and generated files without changing them. |

### Troubleshooting development

If a demo fails after an update, stop Vite, run `pnpm install --frozen-lockfile` and `pnpm components:validate`, then restart with `pnpm dev --force` to refresh Vite's dependency cache. Inspect the browser console for the original import error. Vite prebundles the nested Markdown renderer used by TV-Demo even when the first page is a lazy demo.

By default all demos use published packages. To work on a sibling checkout of `../tv-demo`, install its dependencies and set `VITE_USE_LOCAL_TV_DEMO=true` in the shell before starting Vite. In PowerShell:

```powershell
$env:VITE_USE_LOCAL_TV_DEMO = 'true'
pnpm dev
Remove-Item Env:VITE_USE_LOCAL_TV_DEMO
```

The override is development-only. Production builds always use the installed package.

## Managing components

Use `components.json` to edit the public name, package, slug, category, description, image, repository, CSS, demo and composable metadata. Keep existing slugs stable. The URL `/progressbar`, for example, maps to `@todovue/tv-progress-bar` and the library import `@todovue/tv-ui/progress-bar`.

### Check and update

```bash
pnpm components:check
pnpm components:check tv-button
pnpm components:update tv-button
pnpm components:update --all
```

The check commands query npm and report installed, compatible and latest versions. Use either a short name or a scoped name such as `@todovue/tv-button`. Updates select a compatible stable version, pin it exactly, refresh generated files and validate them. Review major upgrades separately. When changing a major version manually, install the reviewed version with `pnpm add --save-exact @todovue/tv-button@<version>` after replacing the placeholder, then run sync and verification.

### Add a published component

For example, after publishing a package named `@todovue/tv-input`, replace the example image URL with the actual preview URL:

```bash
pnpm components:add tv-input --image https://example.com/input.png --category Actions
pnpm components:validate
pnpm verify
```

The image is required. Optional flags are `--category`, `--name`, `--slug` and `--description`. The component must have a named Vue export. The command detects `./style.css` and `./demo`. A package with a demo must include `README.md` and `CHANGELOG.md`. For a new composable, add its export name to the registry and its declaration to `scripts/types/`.

After editing metadata manually, run `pnpm components:sync` followed by `pnpm components:validate`. The generator maintains `src/entry.ts`, `src/generated-catalog.js`, `src/_component-styles.scss`, the package export map, `scripts/generated-docs.json` and `public/demos/`. Edit the registry or the upstream package instead of editing generated files.

## Testing and distribution

| Command | Scope |
| --- | --- |
| `pnpm format` | Format source files, tests and configuration with Prettier. |
| `pnpm format:check` | Check formatting without writing changes. |
| `pnpm lint` | ESLint for JavaScript, TypeScript and Vue files. |
| `pnpm typecheck` | Check the library TypeScript sources without emitting files. |
| `pnpm test:components` | Registry, routes, simulated additions, updates and documentation cleanup. |
| `pnpm test:plugin` | Global registration, composables, direct imports, styles, Nuxt hooks and strict TypeScript consumer checks. Run `pnpm build` first. |
| `pnpm test:release` | Version markers and duplicate-release protection using simulated inputs. |
| `pnpm test` | Lint, validate the registry, run release and component tests, build the library and test its public API. |
| `pnpm test:consumers` | Test the packed library in temporary Vue and Nuxt apps and run browser checks. Requires fresh `dist/` and `dist-demo/` builds. |
| `pnpm verify` | Run the complete test suite, build both targets and validate the consumers without publishing. |

Consumer tests need registry access or a populated cache. By default they install Playwright Chromium. Set `TV_UI_BROWSER_CHANNEL=chrome` to use an existing Chrome installation. The browser checks cover the development server, the static catalog, search, mobile navigation, clipboard actions, loading errors, SSR and hydration.

Development happens on `develop`. Pull requests to `main` use `(patch)`, `(minor)` or `(major)` in the title. The release workflow validates a candidate before any publication. The `RELEASE_ENABLED` flag controls npm, tags and GitHub Releases. Netlify builds `main` independently with `pnpm build:demo` and serves `dist-demo/`.

## Contributing
PRs and issues are welcome. See:
- `CONTRIBUTING.md`
- `CODE_OF_CONDUCT.md`

## License
MIT © TODOvue
