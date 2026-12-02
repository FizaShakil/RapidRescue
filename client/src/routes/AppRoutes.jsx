import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import PublicLayout from "../components/layout/PublicLayout";
import UserLayout from "../components/layout/UserLayout";
import DriverLayout from "../components/layout/DriverLayout";

// Public pages
import Home from "../pages/public/Home";
import About from "../pages/public/About";
import ServicesPage from "../pages/public/ServicesPage";
import AmbulanceTypesPage from "../pages/public/AmbulanceTypesPage";
import FirstAidPage from "../pages/public/FirstAidPage";
import ContactPage from "../pages/public/ContactPage";
import UnauthorizedPage from "../pages/public/UnauthorizedPage";

// Auth pages
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";

// User pages
import UserDashboard from "../pages/user/UserDashboard";
import BookAmbulancePage from "../pages/user/BookAmbulancePage";
import MyBookingsPage from "../pages/user/MyBookingsPage";
import BookingDetailPage from "../pages/user/BookingDetailPage";
import MedicalProfilePage from "../pages/user/MedicalProfilePage";
import FeedbackPage from "../pages/user/FeedbackPage";
import TrackingPage from "../pages/user/TrackingPage";

// Driver pages
import DriverDashboard from "../pages/driver/DriverDashboard";
import DriverAssignmentPage from "../pages/driver/DriverAssignmentPage";
import DriverBookingsPage from "../pages/driver/DriverBookingsPage";
import DriverBookingDetailPage from "../pages/driver/DriverBookingDetailPage";

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public — Navbar + Footer via PublicLayout */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/ambulance-types" element={<AmbulanceTypesPage />} />
        <Route path="/first-aid" element={<FirstAidPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<ProtectedRoute guestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* User portal */}
      <Route element={<ProtectedRoute allowedRoles={["user"]} />}>
        <Route element={<UserLayout />}>
          <Route path="/user/dashboard"        element={<UserDashboard />} />
          <Route path="/user/book"             element={<BookAmbulancePage />} />
          <Route path="/user/bookings"         element={<MyBookingsPage />} />
          <Route path="/user/bookings/:id"     element={<BookingDetailPage />} />
          <Route path="/user/medical-profile"  element={<MedicalProfilePage />} />
          <Route path="/user/feedback"         element={<FeedbackPage />} />
          <Route path="/user/track/:id"        element={<TrackingPage />} />
        </Route>
      </Route>

      {/* Driver portal */}
      <Route element={<ProtectedRoute allowedRoles={["driver"]} />}>
        <Route element={<DriverLayout />}>
          <Route path="/driver/dashboard"      element={<DriverDashboard />} />
          <Route path="/driver/assignment"     element={<DriverAssignmentPage />} />
          <Route path="/driver/bookings"       element={<DriverBookingsPage />} />
          <Route path="/driver/bookings/:id"   element={<DriverBookingDetailPage />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default AppRoutes;
