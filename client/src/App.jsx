import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from '@/components/common/Navbar'
import Home from '@/pages/Home'
import RfpList from '@/pages/RfpList'
import RfpDetail from '@/pages/RfpDetail'
import AdminUsers from '@/pages/AdminUsers'
import Analytics from '@/pages/Analytics'
import PublicRfp from '@/pages/PublicRfp'
import RfpPublish from '@/pages/RfpPublish'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import ApplicantRegister from '@/pages/ApplicantRegister'
import Profile from '@/pages/Profile'
import ApplicantDashboard from '@/pages/ApplicantDashboard'
import ApplicantProfile from '@/pages/ApplicantProfile'
import ApplicantHome from '@/pages/ApplicantHome'
import ProtectedRoute from '@/routes/ProtectedRoutes'

export default function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/apply" element={<ApplicantHome />} />
        <Route path="/public/rfps/:id" element={<PublicRfp />} />
        <Route element={<ProtectedRoute roles={['applicant']} />}>
          <Route path="/apply/dashboard" element={<ApplicantDashboard />} />
          <Route path="/apply/profile" element={<ApplicantProfile />} />
        </Route>
        <Route element={<ProtectedRoute roles={['admin','manager','contributor']} />}>
          <Route path="/rfps" element={<RfpList />} />
          <Route path="/rfps/:id" element={<RfpDetail />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route element={<ProtectedRoute roles={['admin','manager']} />}>
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/rfps/:id/publish" element={<RfpPublish />} />
        </Route>
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin/users" element={<AdminUsers />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/apply/register" element={<ApplicantRegister />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}