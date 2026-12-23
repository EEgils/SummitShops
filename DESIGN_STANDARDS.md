# SummitShops Design & Engineering Standards

These standards keep SummitShops feeling like a fast, hand-engineered programmer utility rather than a generic generated template.

## 1. Summit Deepslate OKLCH Palette

| Token | OKLCH | Hex | Role |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `oklch(0.145 0.006 258)` | `#090a0d` | Solid page ground |
| `--bg-slot` | `oklch(0.160 0.007 258)` | `#0c0e12` | Recessed Minecraft inventory slot floor |
| `--bg-surface` | `oklch(0.185 0.007 258)` | `#111316` | Resting cards, tables, panels |
| `--bg-elevated` | `oklch(0.222 0.008 258)` | `#191b1f` | Inputs, row hover, active tabs, map popups |
| `--bg-overlay` | `oklch(0.258 0.009 258)` | `#212428` | Native `<dialog>` modals, dropdowns, toasts |
| `--border-subtle` | `rgba(255,255,255,0.065)` | — | Table row dividers and internal hairlines |
| `--border-default` | `rgba(255,255,255,0.11)` | — | Resting card and input borders |
| `--border-control` | `rgba(255,255,255,0.24)` | — | Hover hairline emphasis |
| `--fg-primary` | `oklch(0.945 0.004 258)` | `#ebedef` | Primary ink (avoids pure `#fff` halation) |
| `--fg-secondary` | `oklch(0.745 0.008 258)` | `#a9adb1` | Secondary labels and descriptions |
| `--fg-muted` | `oklch(0.625 0.009 258)` | `#84888d` | Metadata & placeholders (>=4.83:1 WCAG AA) |
| `--accent-gold` | `oklch(0.795 0.125 82)` | `#e4b455` | Prices, active selection, active 3D map pin |
| `--status-open` | `oklch(0.760 0.130 154)` | `#67c98b` | Open / In Stock indicators |
| `--status-low` | `oklch(0.785 0.135 70)` | `#f0a84d` | Low Stock warnings |
| `--status-closed` | `oklch(0.700 0.145 22)` | `#eb7675` | Closed / Out of Stock / destructive states |
| `--status-enchant` | `oklch(0.745 0.115 302)` | `#ba9be9` | Inventory sprite slot border for Enchanted Books |

## 2. Anti-AI Release Checklist

* **Layered CSS Only:** Keep `@layer reset, tokens, base, layout, components, utilities;` on line 1 of `style.css`. Never add `!important` inside `layout` or `components`.
* **No Raw Hex Literals Outside `@layer tokens`:** Always reference semantic tokens and verify >=4.5:1 WCAG AA contrast for text.
* **Typography Pairing:** `Space Grotesk` (`--display`) for brand, page titles, section headers, and hero prices; `IBM Plex Sans` (`--sans`) for body/UI; `JetBrains Mono` (`--mono`) with tabular numerals for coordinates, stock, and counts.
* **Recessed Inventory Slots & Tactile Feedback:** Item sprite containers use `--bg-slot` + `--bevel-slot` (enchanted books add `--status-enchant` border + subtle inset arcane tint). Coordinate chips morph to `Copied ✓` with a subtle GSAP spring pulse.
* **Role-Based Radii & Flat Elevation:** `4px` chips/keycaps, `6px` controls, `8px` cards/tables, `10px` overlays. Resting cards use 1px semi-transparent hairlines with a subtle top inner bevel; shadows are reserved for hover lift and floating overlays.
* **Disciplined GSAP Motion:** Use GSAP (`SummitMotion`) with `prefers-reduced-motion` support and GPU-only `transform`/`autoAlpha` (`<= 300ms`) for initial hero timeline choreography, route entrances, dialogs, spotlight transitions, map popups, copy pulses, and initial telemetry count-up. Never animate high-frequency list renders, search/filter updates, or pagination loads.
* **Zero Blocking Popups:** Never use `window.alert()`, `window.confirm()`, or `window.prompt()`. Use native `<dialog>` via `.showModal()` and `confirmAction()`.
* **No Template Chrome:** No rounded KPI/category pill walls, no ambient dot grids or glows, no uppercase monospace section eyebrows, no decorative `->` arrows, and no raw Unicode icons (use the inline SVG sprite).
* **URL-First State:** Ensure filters, selected shops, and focused map pins persist across page reloads via `URLSearchParams`.
