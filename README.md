# Minecraft Server Shop Directory

A free, static web app hosted on **GitHub Pages** backed by **Supabase** with **Discord Login**.

## Included Files
- `index.html` — Main website structure
- `style.css` — Dark-mode responsive styling
- `app.js` — Search, filters, shop management, and Discord auth logic
- `config.js` — Your Supabase URL, Publishable/Anon key, and server name
- `schema.sql` — Database tables and Row Level Security policies for Supabase

## Quick Setup Checklist
1. **Create a Supabase Project** at [supabase.com](https://supabase.com), open **SQL Editor**, and run `schema.sql`.
2. **Create a Discord App** at [discord.com/developers/applications](https://discord.com/developers/applications):
   - Copy your **Callback URL** from Supabase (`Authentication -> Sign In / Providers -> Discord`).
   - Paste it under Discord **OAuth2 -> Redirects** and save.
   - Copy the **Client ID** and **Client Secret** from Discord back into Supabase and enable Discord.
3. **Host on GitHub Pages**:
   - Upload all files to a public GitHub repository.
   - Go to **Settings -> Pages**, set Source to `Deploy from a branch` (`main` / `/ (root)`).
   - Copy your live GitHub Pages URL (e.g., `https://yourusername.github.io/your-repo/`).
4. **Configure Redirect URLs & `config.js`**:
   - In Supabase (**Authentication -> URL Configuration**), set **Site URL** and **Redirect URLs** to your GitHub Pages URL.
   - Edit `config.js` in GitHub with your `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
