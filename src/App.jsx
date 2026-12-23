import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionRoot } from './components/motion/MotionPrimitives';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicLayout from './components/layout/PublicLayout';
import DashboardLayout from './components/layout/DashboardLayout';

// Public Pages (7)
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import ExploreDonationsPage from './pages/public/ExploreDonationsPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ContactPage from './pages/public/ContactPage';
import NotFoundPage from './pages/NotFoundPage';

// Donor Pages (7)
import DonorDashboardPage from './pages/donor/DonorDashboardPage';
import AddDonationPage from './pages/donor/AddDonationPage';
import MyDonationsPage from './pages/donor/MyDonationsPage';
import DonationDetailsPage from './pages/donor/DonationDetailsPage';
import ReceivedRequestsPage from './pages/donor/ReceivedRequestsPage';
import DonationHistoryPage from './pages/donor/DonationHistoryPage';
import DonorProfilePage from './pages/donor/DonorProfilePage';

// Receiver Pages (6)
import ReceiverDashboardPage from './pages/receiver/ReceiverDashboardPage';
import ExploreFoodPage from './pages/receiver/ExploreFoodPage';
import FoodDetailsPage from './pages/receiver/FoodDetailsPage';
import MyRequestsPage from './pages/receiver/MyRequestsPage';
import PickupTrackingPage from './pages/receiver/PickupTrackingPage';
import ReceiverProfilePage from './pages/receiver/ReceiverProfilePage';

// Volunteer Pages (5)
import VolunteerDashboardPage from './pages/volunteer/VolunteerDashboardPage';
import AvailableTasksPage from './pages/volunteer/AvailableTasksPage';
import MyAssignmentsPage from './pages/volunteer/MyAssignmentsPage';
import PickupDetailsPage from './pages/volunteer/PickupDetailsPage';
import VolunteerHistoryPage from './pages/volunteer/VolunteerHistoryPage';

// Admin Pages (7)
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import DonationManagementPage from './pages/admin/DonationManagementPage';
import RequestManagementPage from './pages/admin/RequestManagementPage';
import VolunteerManagementPage from './pages/admin/VolunteerManagementPage';
import ReportsAnalyticsPage from './pages/admin/ReportsAnalyticsPage';
import ComplaintsManagementPage from './pages/admin/ComplaintsManagementPage';

export default function App() {
  return (
    <MotionRoot>
      <ToastProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/explore" element={<ExploreDonationsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Donor Portal */}
              <Route
                path="/donor"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DonorDashboardPage />} />
                <Route path="add" element={<AddDonationPage />} />
                <Route path="edit/:id" element={<AddDonationPage />} />
                <Route path="donations" element={<MyDonationsPage />} />
                <Route path="donations/:id" element={<DonationDetailsPage />} />
                <Route path="requests" element={<ReceivedRequestsPage />} />
                <Route path="history" element={<DonationHistoryPage />} />
                <Route path="profile" element={<DonorProfilePage />} />
              </Route>

              {/* Receiver Portal */}
              <Route
                path="/receiver"
                element={
                  <ProtectedRoute allowedRoles={['receiver']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<ReceiverDashboardPage />} />
                <Route path="explore" element={<ExploreFoodPage />} />
                <Route path="food/:id" element={<FoodDetailsPage />} />
                <Route path="requests" element={<MyRequestsPage />} />
                <Route path="tracking" element={<PickupTrackingPage />} />
                <Route path="profile" element={<ReceiverProfilePage />} />
              </Route>

              {/* Volunteer Portal */}
              <Route
                path="/volunteer"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<VolunteerDashboardPage />} />
                <Route path="tasks" element={<AvailableTasksPage />} />
                <Route path="assignments" element={<MyAssignmentsPage />} />
                <Route path="pickups/:id" element={<PickupDetailsPage />} />
                <Route path="history" element={<VolunteerHistoryPage />} />
              </Route>

              {/* Admin Portal */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="users" element={<UserManagementPage />} />
                <Route path="donations" element={<DonationManagementPage />} />
                <Route path="requests" element={<RequestManagementPage />} />
                <Route path="volunteers" element={<VolunteerManagementPage />} />
                <Route path="reports" element={<ReportsAnalyticsPage />} />
                <Route path="complaints" element={<ComplaintsManagementPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ToastProvider>
    </MotionRoot>
  );
}
