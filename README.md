# SummitShops

A community shop directory, live item marketplace, and interactive 3D spawn map for Minecraft servers—built with zero-build vanilla HTML, layered CSS (`@layer`), ES-module JavaScript, Three.js, and Supabase.

## Key Features

* **High-Density Market (`Table | Grid`)**: Compare item stock, stack sizes, tabular prices, and copyable coordinates in a compact sortable table or switch to card view.
* **Dedicated Shareable Item Pages (`#item?id=<id>`)**: Share any item directly in Discord. Opening the link loads a dedicated item-first page displaying the large item sprite, price & per-unit cost, notes, embedded shop photo & details, a live interactive square 3D mini-map already zoomed into the shop on the side, price comparisons across other shops, more items from the same shop, and featured server listings.
* **Keyboard-First Navigation**: Press **`Ctrl+K`** (or **`Cmd+K`**) anywhere to open the Quick Jump Command Palette, or press **`/`** to focus the active page search input.
* **Interactive 3D Spawn Map (`map3d.js`)**: Three.js GLB/DRACO viewer with GPU-positioned shop pins, automatic pin clustering, custom per-shop camera angles persisted to Supabase, zero hover raycasting lag, and automatic WebGL pause when viewing other tabs.
* **Shop Owner & Public Hall Workspace**: Discord OAuth login, co-owner management, ownership transfer, 3D map pin placement, fast item autocomplete with vanilla 26.4 textures, bulk paste, duplicate detection, and wired inline **Qty / Price / Currency** editing with optimistic updates and rollback.
* **Admin Control Panel**: Player-first shop accordion, item texture monitor, shop health & staff flag queue, role management, and native `<dialog>` editors.

## Project Structure

* `index.html` — Semantic shell with inline 16px SVG icon sprite, adaptive SVG favicon, Discord OpenGraph metadata, and native `<dialog>` modals.
* `style.css` — Zero-build `@layer` stylesheet (`reset, tokens, base, layout, components, utilities`) using the WCAG-verified **Summit Deepslate OKLCH** color system.
* `app.js` — Application state, URL routing, Supabase queries, Market table/grid renderer, Quick Jump palette, native confirmation dialogs, and wired inline stock editing.
* `map3d.js` — On-demand Three.js 3D spawn map viewer with GPU pin transforms and `SummitMap.whenReady()`.
* `config.js` — Server title, default currency (`DEFAULT_CURRENCY`), 3D model URL, storage bucket, and Supabase credentials.
* `DESIGN_STANDARDS.md` — Visual tokens, engineering rules, and the anti-AI release checklist for future changes.

## Setup & Deployment

1. Add your Supabase URL, Publishable/Anon Key, `SERVER_NAME`, and `DEFAULT_CURRENCY` in `config.js`.
2. Ensure your `map.glb` file is hosted in the repository root alongside `index.html`.
3. Serve over HTTP/HTTPS (GitHub Pages, Netlify, Vercel, or a local static server).
4. **Security note for Exception Accounts**: Move password verification for non-Discord exception accounts into a Supabase Edge Function backed by salted hashing (`Argon2`/`bcrypt`) and enforce admin/co-owner permissions with Postgres Row Level Security (RLS).
