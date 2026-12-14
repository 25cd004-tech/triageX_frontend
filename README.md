# TriageX AI Frontend (React + TS + Tailwind)

Frontend-only TriageX AI application (Vite + React + TypeScript + Tailwind CSS), structured for future Supabase integration.

## Start the app

```bash
npm install
npm run dev
```

## Routes

- `/landing` public overview
- `/intake` QR patient self check-in
- `/login` staff sign-in
- `/reception`, `/register` receptionist / admin
- `/queue` triage board (all staff)
- `/doctor` doctor workspace + pregnancy records
- `/admin` insights & analytics (admin)
- `/qr` printable check-in QR (receptionist / admin)

Routes are role-guarded in `src/App.tsx` and the shared modular state lives in `src/store.tsx`.
