import { Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PreferencesProvider } from './context/PreferencesContext'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import AgendaPage from './pages/AgendaPage'
import MyPlanPage from './pages/MyPlanPage'
import SessionDetailPage from './pages/SessionDetailPage'
import AttendeesPage from './pages/AttendeesPage'
import PersonDetailPage from './pages/PersonDetailPage'

function AppContent() {
  const { attendee, loading } = useAuth()
  if (loading) {
    return <div className="app-loading">Loading…</div>
  }
  if (!attendee) {
    return <LoginPage />
  }
  return (
    <PreferencesProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/agenda" element={<AgendaPage />} />
          <Route path="/plan" element={<MyPlanPage />} />
          <Route path="/session/:id" element={<SessionDetailPage />} />
          <Route path="/people" element={<AttendeesPage />} />
          <Route path="/person/:id" element={<PersonDetailPage />} />
        </Routes>
      </Layout>
    </PreferencesProvider>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
