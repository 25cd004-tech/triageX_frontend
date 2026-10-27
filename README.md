# TriageX AI Frontend (React + TS + Tailwind)

```bash
npm install
cp .env.example .env     # set VITE_API_URL to your FastAPI URL (optional)
npm run dev
```
Routes: `/` landing · `/intake` QR patient flow · `/login` · `/reception` · `/register` · `/queue` · `/doctor` · `/admin`
Backend hook: `src/api.ts` calls `POST /api/risk-assessment` with `{symptoms, vitals, age}` and falls back to a local mock.
Expected response: `{priority, department, redFlags, summary}`.
