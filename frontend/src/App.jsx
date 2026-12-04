import { MotionConfig } from 'motion/react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import { ToastProvider } from './components/Toast.jsx'
import PanelLayout from './layouts/PanelLayout.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import AdminCategories from './pages/admin/Categories.jsx'
import AdminDashboard from './pages/admin/Dashboard.jsx'
import AdminOrganizations from './pages/admin/Organizations.jsx'
import AdminUsers from './pages/admin/Users.jsx'
import Account from './pages/Account.jsx'
import NotFound from './pages/NotFound.jsx'
import OrgApplications from './pages/org/Applications.jsx'
import OrgCertificates from './pages/org/Certificates.jsx'
import OrgDashboard from './pages/org/Dashboard.jsx'
import OrgHours from './pages/org/Hours.jsx'
import ProjectForm from './pages/org/ProjectForm.jsx'
import OrgProjects from './pages/org/Projects.jsx'
import ForgotPassword from './pages/public/ForgotPassword.jsx'
import Home from './pages/public/Home.jsx'
import Login from './pages/public/Login.jsx'
import ProjectDetail from './pages/public/ProjectDetail.jsx'
import Projects from './pages/public/Projects.jsx'
import Register from './pages/public/Register.jsx'
import ResetPassword from './pages/public/ResetPassword.jsx'
import VolunteerApplications from './pages/volunteer/Applications.jsx'
import VolunteerCertificates from './pages/volunteer/Certificates.jsx'
import VolunteerDashboard from './pages/volunteer/Dashboard.jsx'
import VolunteerHours from './pages/volunteer/Hours.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/:id" element={<ProjectDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route element={<ProtectedRoute role="VOLUNTEER" />}>
                <Route path="/volunteer" element={<PanelLayout />}>
                  <Route index element={<VolunteerDashboard />} />
                  <Route path="projects" element={<Projects base="/volunteer/projects" />} />
                  <Route path="projects/:id" element={<ProjectDetail base="/volunteer/projects" />} />
                  <Route path="applications" element={<VolunteerApplications />} />
                  <Route path="hours" element={<VolunteerHours />} />
                  <Route path="certificates" element={<VolunteerCertificates />} />
                  <Route path="account" element={<Account />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Route>
              <Route element={<ProtectedRoute role="ORGANIZATION" />}>
                <Route path="/org" element={<PanelLayout />}>
                  <Route index element={<OrgDashboard />} />
                  <Route path="projects" element={<OrgProjects />} />
                  <Route path="projects/new" element={<ProjectForm />} />
                  <Route path="projects/:id/edit" element={<ProjectForm />} />
                  <Route path="applications" element={<OrgApplications />} />
                  <Route path="hours" element={<OrgHours />} />
                  <Route path="certificates" element={<OrgCertificates />} />
                  <Route path="account" element={<Account />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Route>
              <Route element={<ProtectedRoute role="ADMIN" />}>
                <Route path="/admin" element={<PanelLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="organizations" element={<AdminOrganizations />} />
                  <Route path="categories" element={<AdminCategories />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="account" element={<Account />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Route>
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </BrowserRouter>
  )
}
