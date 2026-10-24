import { localAssess, type Vitals } from './data'
const API = import.meta.env.VITE_API_URL as string | undefined

// Calls your FastAPI POST /api/risk-assessment; falls back to the local mock if the backend is unreachable.
export async function assess(symptoms: string, vitals: Vitals, age: number) {
  if (API) {
    try {
      const res = await fetch(`${API}/api/risk-assessment`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms, vitals, age })
      })
      if (res.ok) return await res.json() as ReturnType<typeof localAssess>
    } catch { /* fall through */ }
  }
  return localAssess(symptoms, vitals, age)
}
