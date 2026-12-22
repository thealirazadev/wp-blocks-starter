# WP Blocks Starter

WP Blocks Starter is a WordPress plugin boilerplate for building modern Gutenberg blocks with the current block workflow: a `block.json` manifest (`apiVersion: 3`), a `@wordpress/scripts` build pipeline, and a TypeScript + React editor. It ships one fully working example block, `wp-blocks-starter/callout`, a highlighted callout with an editable heading, editable body text, a selectable icon, a theme-driven accent color, and registered block style variations. The Callout block is the copy-this pattern: to add a new block, duplicate `src/callout`, rename it, and adjust the manifest and components.

## Features

- Example `Callout` block with editable heading and body (RichText), selectable icon, theme-palette accent color, and adjustable heading level (h2 to h4).
- Three registered block style variations: Default, Bordered, Filled.
- `InspectorControls` sidebar panel and a block toolbar heading-level control.
- `block.json` manifest with `apiVersion: 3`, declarative styles, `supports` for spacing and color, and an `example` for the inserter preview.
- Static save output with attributes stored in post content; a documented dynamic `render.php` pattern for blocks that need server rendering.
- Colors, spacing, and typography sourced from `theme.json` preset tokens (CSS custom properties) rather than hardcoded values.
- `@wordpress/scripts` build tooling, TypeScript, SCSS for editor and frontend styles, and `@wordpress/i18n` translation with a text domain.
- Linting and formatting for JS/TS (`@wordpress/eslint-plugin`, Prettier), SCSS (stylelint), and PHP (PHPCS with the WordPress standard).
- Local development environment via `@wordpress/env` (wp-env).

## Tech stack

- WordPress plugin (PHP bootstrap, block registration via `register_block_type` reading `block.json`).
- PHP 8.0+ following the WordPress Coding Standards, prefix `wpbs_` / `WPBS_`, text domain `wp-blocks-starter`.
- JavaScript + TypeScript + React editor using `@wordpress/block-editor`, `@wordpress/components`, `@wordpress/i18n`, `@wordpress/element`.
- Build tooling: `@wordpress/scripts` (webpack + Babel + the dependency-extraction plugin).
- SCSS compiled to `index.css` (editor only, from `editor.scss`) and `style-index.css` (editor and frontend, from `style.scss`).
- Node/npm for the build; Composer (optional) for PHPCS.
- `@wordpress/env` for a local WordPress instance.

## Prerequisites

- Node.js 20.17+ with npm 11 or newer (CI uses Node 24, which bundles npm 11). The lockfile is
  written by npm 11; npm 10 (bundled with Node 20 and 22) refuses it in `npm ci`, so run
  `npm install -g npm@11` first on those versions.
- PHP 8.0+ (only needed for PHPCS and `npm run test:php`; WordPress itself runs inside wp-env).
- Docker Desktop (required by `@wordpress/env`).
- Composer 2.x (optional; only for PHPCS).
- A WordPress 6.6+ target (the version wp-env provisions by default).

## Install

```bash
npm install
composer install   # optional: PHPCS tooling
```

## Run and build

```bash
npm start           # wp-scripts start: watch mode, rebuilds src/ into build/ on change
npm run build       # wp-scripts build + build-blocks-manifest: production bundle and build/blocks-manifest.php
npm run env:start   # start the local WordPress site (http://localhost:8888)
npm run env:stop    # stop the local WordPress site
```

The plugin loads compiled blocks from `build/`. Run `npm run build` (or `npm start`) at least once before activating the plugin, then activate "WP Blocks Starter" in `wp-admin`.

## Test

```bash
npm run lint:js     # ESLint over src/
npm run lint:css    # stylelint over src/ SCSS
npm run lint:php    # PHPCS over PHP files (requires composer install)
npm run test:unit   # Jest unit tests (wp-scripts test-unit-js)
npm run test:php    # PHP tests for block registration and translations (plain PHP 8.0+, no Composer needed)
```

There are no end-to-end tests yet; the editing round-trip is covered by the manual QA checklist in
`docs/testing.md`.

`npm run build` and the lint + unit tests must pass before any feature is considered done. See `docs/testing.md`.

## Project structure

```
wp-blocks-starter/
  wp-blocks-starter.php     Plugin bootstrap: constants, block registration
  includes/                 PHP helpers (block registration, i18n loading)
  src/callout/              The example block source (block.json, TS/TSX, SCSS)
  build/                    Compiled output from wp-scripts (gitignored)
  languages/                Translation template (.pot)
  docs/                     Architecture, design, testing, and design decisions
  package.json / composer.json / tsconfig.json / phpcs.xml.dist
```

See `docs/architecture.md` for the full tree and rationale, and `docs/decisions.md` for the design decisions behind the block and the tooling.

## Upgrade notes

### Callout icon drawn by CSS instead of inline SVG

The callout no longer saves its icon as an inline `<svg>` in post content. WordPress strips SVG from content saved by users without the `unfiltered_html` capability (authors, contributors, and everyone except super admins on multisite), so for them the icon disappeared and the block could show as invalid after a reload. The saved markup now holds an empty `<span class="wpbs-callout__icon" aria-hidden="true">`, and the stylesheet draws the glyph for the `wpbs-callout--icon-{icon}` class as a CSS mask in the accent color.

- Existing posts keep working: block deprecations accept the old SVG markup, and also old markup whose SVG was already stripped, without a validation warning. A post switches to the new markup the next time it is saved in the editor. Until then, posts with the SVG still show the icon, and posts whose SVG was already stripped show no icon on the front end; opening and updating such a post brings the icon back.
- If your theme styled the icon as an SVG (for example with `fill`), set `color` or `background-color` on `.wpbs-callout__icon` instead. Its size is still set with `width` and `height`.

## License

License: MIT
