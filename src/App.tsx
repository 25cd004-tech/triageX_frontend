import { Routes, Route, Navigate } from 'react-router-dom'
import { StaffLayout } from './ui'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Intake from './pages/Intake'
import Reception from './pages/Reception'
import Queue from './pages/Queue'
import Doctor from './pages/Doctor'
import Admin from './pages/Admin'
import QrPage from './pages/QrPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/intake" element={<Intake mode="patient" />} />
      <Route element={<StaffLayout />}>
        <Route path="/reception" element={<Reception />} />
        <Route path="/register" element={<Intake mode="reception" />} />
        <Route path="/queue" element={<Queue />} />
        <Route path="/doctor" element={<Doctor />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/qr" element={<QrPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
