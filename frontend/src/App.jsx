import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import Landing from './pages/Landing.jsx'
import { Login, Register } from './pages/Auth.jsx'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Farms = lazy(() => import('./pages/Farms.jsx'))
const CropDoctor = lazy(() => import('./pages/CropDoctor.jsx'))
const CropRecommendation = lazy(() => import('./pages/CropRecommendation.jsx'))
const Weather = lazy(() => import('./pages/Weather.jsx'))
const Irrigation = lazy(() => import('./pages/Irrigation.jsx'))
const Market = lazy(() => import('./pages/Market.jsx'))
const Assistant = lazy(() => import('./pages/Assistant.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/farms" element={<Farms />} />
        <Route path="/crop-doctor" element={<CropDoctor />} />
        <Route path="/crop-recommendation" element={<CropRecommendation />} />
        <Route path="/weather" element={<Weather />} />
        <Route path="/irrigation" element={<Irrigation />} />
        <Route path="/market" element={<Market />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
