import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import PanelLayout from './layouts/PanelLayout.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import NotFound from './pages/NotFound.jsx'
import Home from './pages/public/Home.jsx'
import Login from './pages/public/Login.jsx'
import ProjectDetail from './pages/public/ProjectDetail.jsx'
import Projects from './pages/public/Projects.jsx'
import Register from './pages/public/Register.jsx'

function Placeholder({ title }) {
  return <h1 style={{ paddingTop: 40 }}>{title}</h1>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route element={<ProtectedRoute role="VOLUNTEER" />}>
            <Route path="/volunteer" element={<PanelLayout />}>
              <Route index element={<Placeholder title="Gönüllü özeti" />} />
              <Route path="projects" element={<Projects base="/volunteer/projects" />} />
              <Route path="projects/:id" element={<ProjectDetail base="/volunteer/projects" />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute role="ORGANIZATION" />}>
            <Route path="/org" element={<PanelLayout />}>
              <Route index element={<Placeholder title="Kuruluş özeti" />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute role="ADMIN" />}>
            <Route path="/admin" element={<PanelLayout />}>
              <Route index element={<Placeholder title="Yönetim özeti" />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
