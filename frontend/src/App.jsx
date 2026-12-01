import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ReferralsPage from './pages/ReferralsPage';
import CandidateProfile from './pages/CandidateProfile';
import EmployeeProfile from './pages/EmployeeProfile';
import Invitations from './pages/Invitations';
import Profile from './pages/Profile';
import Jobs from './pages/Jobs';
import EmployeeJobs from './pages/EmployeeJobs';
import Candidates from './pages/Candidates';
import SkillQuiz from './pages/SkillQuiz';

export default function App() {
  return (
    <div className="min-h-screen bg-paper text-ink font-body">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/student" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="/employee" element={<ProtectedRoute roles={['employee']}><EmployeeDashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute roles={['student']}><Profile /></ProtectedRoute>} />
        <Route path="/quiz" element={<ProtectedRoute roles={['student']}><SkillQuiz /></ProtectedRoute>} />
        <Route path="/jobs" element={<ProtectedRoute roles={['student']}><Jobs /></ProtectedRoute>} />
        <Route path="/employee/jobs" element={<ProtectedRoute roles={['employee']}><EmployeeJobs /></ProtectedRoute>} />
        <Route path="/employee/jobs/:id/candidates" element={<ProtectedRoute roles={['employee']}><Candidates /></ProtectedRoute>} />
        <Route path="/candidates/:id" element={<ProtectedRoute roles={['employee', 'admin']}><CandidateProfile /></ProtectedRoute>} />
        <Route path="/employee/profile" element={<ProtectedRoute roles={['employee']}><EmployeeProfile /></ProtectedRoute>} />
        <Route path="/invitations" element={<ProtectedRoute roles={['student']}><Invitations /></ProtectedRoute>} />
        <Route path="/employee/invitations" element={<ProtectedRoute roles={['employee']}><Invitations /></ProtectedRoute>} />
        <Route path="/referrals" element={<ProtectedRoute roles={['student', 'employee']}><ReferralsPage /></ProtectedRoute>} />
      </Routes>
    </div>
  );
}
