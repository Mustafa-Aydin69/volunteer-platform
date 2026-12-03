import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import PanelLayout from './layouts/PanelLayout.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import NotFound from './pages/NotFound.jsx'

function Placeholder({ title }) {
  return <h1 style={{ paddingTop: 40 }}>{title}</h1>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Placeholder title="Ana sayfa" />} />
            <Route path="/projects" element={<Placeholder title="Projeler" />} />
            <Route path="/login" element={<Placeholder title="Giriş" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route element={<ProtectedRoute role="VOLUNTEER" />}>
            <Route path="/volunteer" element={<PanelLayout />}>
              <Route index element={<Placeholder title="Gönüllü özeti" />} />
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
