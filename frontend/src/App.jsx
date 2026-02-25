import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import SiteGate from './components/SiteGate'

import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import StudentDashboard from './pages/student/StudentDashboard'
import ExamRoom from './pages/student/ExamRoom'
import ResultsPage from './pages/student/ResultsPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import ExamManager from './pages/admin/ExamManager'
import QuestionEditor from './pages/admin/QuestionEditor'
import StudentManager from './pages/admin/StudentManager'
import ExamResults from './pages/admin/ExamResults'

export default function App() {
  return (
    <SiteGate>
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Student routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute requiredRole="STUDENT"><StudentDashboard /></ProtectedRoute>
          } />
          <Route path="/exam/:examId" element={
            <ProtectedRoute requiredRole="STUDENT"><ExamRoom /></ProtectedRoute>
          } />
          <Route path="/results/:sessionId" element={
            <ProtectedRoute requiredRole="STUDENT"><ResultsPage /></ProtectedRoute>
          } />

          {/* Admin routes */}
          <Route path="/admin" element={
            <ProtectedRoute requiredRole="ADMIN"><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/admin/exams" element={
            <ProtectedRoute requiredRole="ADMIN"><ExamManager /></ProtectedRoute>
          } />
          <Route path="/admin/exams/:examId/questions" element={
            <ProtectedRoute requiredRole="ADMIN"><QuestionEditor /></ProtectedRoute>
          } />
          <Route path="/admin/students" element={
            <ProtectedRoute requiredRole="ADMIN"><StudentManager /></ProtectedRoute>
          } />
          <Route path="/admin/exams/:examId/results" element={
            <ProtectedRoute requiredRole="ADMIN"><ExamResults /></ProtectedRoute>
          } />

          {/* Default */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
    </SiteGate>
  )
}
