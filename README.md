# 🧪 AI Visual Lab

Interactive visualizations to understand how AI works — built with React + Vite.

## Structure

```
src/
├── App.jsx                         ← Router
├── main.jsx                        ← Entry point
├── index.css                       ← Global styles
├── components/
│   └── NavBar.jsx                  ← Shared navigation
└── pages/
    ├── Home.jsx                    ← Landing page (all visualizations)
    └── TokenOptimization.jsx       ← Visualization #1
```

## Adding a New Visualization

1. Create `src/pages/YourTopic.jsx`
2. Add a route in `src/App.jsx`:
   ```jsx
   <Route path="/your-topic" element={<YourTopic />} />
   ```
3. Add a card in `src/pages/Home.jsx` in the `VISUALIZATIONS` array with `ready: true`

## Local Development

```bash
npm install
npm run dev
```

## Deploy

Push (or merge) to `main`. GitHub Actions asks Prism's C2 server to build and
serve `main` at https://labs.prismskills.ai. Details in `ops/README.md`.

The `/api/*` routes don't run under `npm run dev`. To try them locally:
`npm run build && node --env-file=.env.local server/api.mjs` (port 3020).
