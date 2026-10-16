# Deployment (Vercel)

This site is a **static** multi-page app — the HTML/CSS/JS live in `src/` and
`src/output.css` (Tailwind build output) is committed. No server or build step
is required for Vercel to serve it.

## How routing works

| URL | Serves |
| --- | --- |
| `/` | `/src/index.html` (via the rewrite in `vercel.json`) |
| `/src/cyber.html` | main store page |
| `/src/product.html` | product catalog + filters |
| `/src/Login.html` | login |
| `/src/create-acct.html` | signup |

`vercel.json` also redirects the old lowercase `/src/login.html` to
`/src/Login.html`, because Vercel's Linux filesystem is case-sensitive.

## Deploy via GitHub (recommended)

1. Commit and push the changes to `github.com/Debby-Tech968/E-commerce-website`.
2. Go to <https://vercel.com/new>.
3. Sign in with GitHub and **Import** the `E-commerce-website` repository.
4. Leave every setting at its default:
   - **Framework Preset:** Other
   - **Build Command:** (empty)
   - **Output Directory:** (empty / `.`)
   - **Install Command:** default
5. Click **Deploy**. After the first deploy, every push to `main`
   automatically redeploys.

## Deploy via the CLI (alternative)

```powershell
vercel login          # opens the browser once
vercel --prod         # deploys this folder to production
```

## Local development

```powershell
npm install
npm run dev           # Tailwind watch mode -> rebuilds src/output.css
```

Then serve the folder statically (any static server works), e.g.:

```powershell
npx serve .
```

Open <http://localhost:3000/src/index.html>.

## Notes

- Products come from the public **Fake Store API** (`https://fakestoreapi.com`).
  All access is centralised in `src/api.js` with caching, timeouts and retries.
- Login/signup are **client-side only** (`localStorage`). This is fine for a
  portfolio demo but is **not real authentication** — passwords are stored in
  plain text in the browser and there is no server.
