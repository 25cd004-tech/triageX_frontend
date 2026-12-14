import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { StaffLayout } from './ui'
import { usePatients, homeFor } from './store'
import type { Role } from './store'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Intake from './pages/Intake'
import Reception from './pages/Reception'
import Queue from './pages/Queue'
import Doctor from './pages/Doctor'
import Admin from './pages/Admin'
import QrPage from './pages/QrPage'

/** Redirects unauthenticated users to /login. */
function ProtectedLayout() {
  const { role } = usePatients()
  if (!role) return <Navigate to="/login" replace />
  return <StaffLayout />
}

/** Blocks routes the signed-in role may not open. */
function RequireRole({ roles }: { roles: Role[] }) {
  const { role } = usePatients()
  if (!role) return <Navigate to="/login" replace />
  if (!roles.includes(role)) return <Navigate to={homeFor(role)} replace />
  return <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/landing" element={<Landing />} />
      <Route path="/intake" element={<Intake mode="patient" />} />
      <Route element={<ProtectedLayout />}>
        <Route element={<RequireRole roles={['receptionist', 'admin']} />}>
          <Route path="/reception" element={<Reception />} />
          <Route path="/register" element={<Intake mode="reception" />} />
          <Route path="/qr" element={<QrPage />} />
        </Route>
        <Route element={<RequireRole roles={['receptionist', 'doctor', 'admin']} />}>
          <Route path="/queue" element={<Queue />} />
        </Route>
        <Route element={<RequireRole roles={['doctor', 'admin']} />}>
          <Route path="/doctor" element={<Doctor />} />
        </Route>
        <Route element={<RequireRole roles={['admin']} />}>
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
