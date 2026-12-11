# Skycast Weather (React + TypeScript + Vite + Tailwind + PWA)

    npm install
    npm run dev        # http://localhost:5173
    npm test           # unit tests (alerts, recommendations, trend, search cleanup)
    npm run build      # type-check + production build into dist/
    npm run preview    # serve the build; PWA install + offline work here

## Deploy (free)
- **Netlify:** drag the project to app.netlify.com or connect the repo (settings come from `netlify.toml`).
- **Vercel:** import the repo (`vercel.json` handles routing). Build command `npm run build`, output `dist`.
Both give HTTPS, which Android needs for "Install app".

Data: Open-Meteo (forecast, air quality, geocoding), BigDataCloud (place name), Windy embed (rain map). No API keys.
