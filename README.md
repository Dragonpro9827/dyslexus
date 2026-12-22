# Dyslexus

Edit the sources in `src/`. Node 20 or newer is sufficient. There are no package dependencies.

```sh
node scripts/build.mjs
node scripts/verify-cleanup.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ for a local preview. The production service worker only registers on the public GitHub Pages site.

Commit the generated `index.html`, `sw.js` and `assets/build/` together with source changes. The worker installs the matching page and public bundles as one release. Content-addressed artwork uses cache-first loading. Other covers revalidate online. The Worker backend is unchanged.

For the local file editor run `node scripts/build.mjs --standalone` and open `standalone.html` next to the assets. Keep that export out of the Pages commit.

Smoke test the shelf, keyboard search, rotation, duplicate copies, the Projects tab and Map on desktop and a narrow phone. Check the owner view after a Worker preview. For edition research see `docs/research.md` and `docs/edition-audit.json`.
