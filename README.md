# SummitShops

A community shop directory, item marketplace, and interactive 3D spawn map built for Minecraft servers—powered by vanilla HTML, CSS, and JavaScript on the front end and Supabase on the back end.

## Features

* **Marketplace & Shop Directory:** Browse live item listings across shops, filter by category or stock status, sort by price or recency, search shops by name, Minecraft IGN, plot number, or coordinates, and copy coordinates with one click.

* **Interactive 3D Spawn Map (`map3d.js`):** Explore a Three.js viewer for `map.glb` with shop pins, zoom scaling, pin clustering when zoomed out, shop popups, and custom per-shop camera angles (`pin_cam_dx`, `pin_cam_dy`, `pin_cam_dz`) persisted to Supabase.

* **Shop Owner Workspace:** Sign in with Discord OAuth to create and manage shops, drop or move 3D map pins, save custom camera angles, add single or bulk items, check for duplicate items already in your shop, and edit **Qty**, **Price**, and **Currency** inline directly inside your stock list.

* **Fast Item Entry:** Search existing live items as you type in a dropdown below the **Item Name** input to autofill item details from existing listings, or paste comma/pipe-separated lists in bulk mode.

* **Admin Controls (`migration-v4.sql`):** Manage registered user profiles, grant or revoke admin access, block or unblock users, and edit or remove shops and item listings.

## Project Structure

* `index.html` — Page layout for Home, Browse Items, Shops, 3D Map, Profile, and Admin views.

* `app.js` — Application state, Supabase queries and mutations, filtering/sorting, fast item entry, duplicate prompts, and inline stock editing.

* `map3d.js` — Three.js 3D map scene, GLB/DRACO loading, pin placement, pin clustering, and camera angle capture/persistence.

* `style.css` — Dark stone theme, responsive grids, inline stock row formatting, and map/popover styling.

* `config.js` — Client configuration (`SERVER_NAME`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `MAP_MODEL_URL`).

* `migration-v4.sql` — Database columns (`plot_number`, `image_url`, `pin_cam_dx`, `pin_cam_dy`, `pin_cam_dz`), helper functions, RLS policies, and profile sync trigger.

* `map.glb` — 3D spawn map model loaded by the map viewer.

## Setup & Deployment

1. **Create a Supabase Project**

   * Set up a project in Supabase and enable **Discord** under **Authentication → Providers** with your site URL configured as the redirect URL.

2. **Run the Database Migration**

   * Open **SQL Editor** in Supabase, paste the contents of `migration-v4.sql`, and run it.

3. **Configure `config.js`**

   * Add your `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SERVER_NAME`, and `MAP_MODEL_URL` (for example, `"map.glb"`).

4. **Host the Files**

   * Serve the repository over HTTP/HTTPS (such as GitHub Pages, Netlify, Vercel, or a local static server) so ES modules and `map.glb` load properly.
