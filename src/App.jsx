import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import PatientDashboard from './pages/patient/PatientDashboard'
import FindDoctors from './pages/patient/FindDoctors'
import BookAppointment from './pages/patient/BookAppointment'
import MyAppointments from './pages/patient/MyAppointments'
import DoctorDashboard from './pages/doctor/DoctorDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <>
      <Navbar />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute role="patient">
                <PatientDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctors"
            element={
              <ProtectedRoute role="patient">
                <FindDoctors />
              </ProtectedRoute>
            }
          />
          <Route
            path="/book/:doctorId"
            element={
              <ProtectedRoute role="patient">
                <BookAppointment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute role="patient">
                <MyAppointments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor"
            element={
              <ProtectedRoute role="doctor">
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <img src="/logo.svg" alt="MediCare" className="brand-logo" />
            <span className="brand-text">MediCare</span>
            <p>Hospital appointment booking made simple.</p>
          </div>
          <div className="footer-col">
            <strong>Patients</strong>
            <a href="/doctors">Find a doctor</a>
            <a href="/my-appointments">My appointments</a>
            <a href="/register">Create account</a>
          </div>
          <div className="footer-col">
            <strong>Resources</strong>
            <a href="/">How it works</a>
            <a href="/register">Doctor registration</a>
            <a href="/">Contact support</a>
          </div>
          <div className="footer-col">
            <strong>Contact</strong>
            <span>info@medicare.example</span>
            <span>+1 555 000 1234</span>
            <span>Mon–Sat, 9am–6pm</span>
          </div>
        </div>
        <div className="container">
          <p className="footer-copy">
            © {new Date().getFullYear()} MediCare Hospital. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  )
}
