import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';

// Public Pages
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import MembersPage from './pages/admin/MembersPage';
import AddMemberPage from './pages/admin/AddMemberPage';
import EditMemberPage from './pages/admin/EditMemberPage';
import PendingApprovalsPage from './pages/admin/PendingApprovalsPage';
import PlansPage from './pages/admin/PlansPage';
import MembershipsPage from './pages/admin/MembershipsPage';
import AttendancePage from './pages/admin/AttendancePage';
import AttendanceHistoryPage from './pages/admin/AttendanceHistoryPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

// Member Pages
import MemberDashboard from './pages/member/MemberDashboard';
import MemberProfilePage from './pages/member/MemberProfilePage';
import MemberMembershipPage from './pages/member/MemberMembershipPage';
import MemberAttendancePage from './pages/member/MemberAttendancePage';

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Admin Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AppLayout role="admin" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="members/add" element={<AddMemberPage />} />
          <Route path="members/edit/:id" element={<EditMemberPage />} />
          <Route path="approvals" element={<PendingApprovalsPage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="memberships" element={<MembershipsPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="attendance/history" element={<AttendanceHistoryPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
        </Route>
      </Route>

      {/* Member Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['member']} />}>
        <Route path="/member" element={<AppLayout role="member" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<MemberDashboard />} />
          <Route path="membership" element={<MemberMembershipPage />} />
          <Route path="attendance" element={<MemberAttendancePage />} />
          <Route path="profile" element={<MemberProfilePage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
