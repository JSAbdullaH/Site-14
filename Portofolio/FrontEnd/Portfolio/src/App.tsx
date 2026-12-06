import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import Landing from "@/features/landing/Landing";
import Signin from "@/features/auth/Signin";
import ForgotPassword from "@/features/auth/ForgotPassword";
import ResetPassword from "@/features/auth/ResetPassword";
import AcceptInvite from "@/features/auth/AcceptInvite";
import Account from "@/features/account/Account";
import TeamPage from "@/features/team/TeamPage";
import MapPage from "@/features/map/MapPage";
import SitesPage from "@/features/sites/SitesPage";
import SiteEditPage from "@/features/sites/SiteEditPage";
import ReportsPage from "@/features/reports/ReportsPage";
import TasksPage from "@/features/tasks/TasksPage";
import HistoryPage from "@/features/history/HistoryPage";
import DevicesPage from "@/features/devices/DevicesPage";
import MarketplacePage from "@/features/marketplace/MarketplacePage";
import AlertsPage from "@/features/alerts/AlertsPage";
import VisitPage from "@/features/visit/VisitPage";
import VisitQrPage from "@/features/visit/VisitQrPage";
import PairPage from "@/features/pair/PairPage";
import TrackerPage from "@/features/pair/TrackerPage";
import { flags } from "@/shared/lib/flags";
import AdminRoute from "@/features/admin/components/AdminRoute";
import AdminSignin from "@/features/admin/AdminSignin";
import OverviewPage from "@/features/admin/OverviewPage";
import OrdersPage from "@/features/admin/OrdersPage";
import ProductsPage from "@/features/admin/ProductsPage";
import CompaniesPage from "@/features/admin/CompaniesPage";
import AllDevicesPage from "@/features/admin/AllDevicesPage";
import PlatformSitesPage from "@/features/admin/SitesPage";
import PlatformUsersPage from "@/features/admin/UsersPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signin" element={<Signin />} />
      <Route path="/signup" element={<Navigate to="/signin" replace />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/invite/:token" element={<AcceptInvite />} />
      <Route path="/visit" element={<VisitPage />} />
      <Route path="/visit/qr" element={<VisitQrPage />} />
      <Route path="/pair" element={<PairPage />} />
      <Route path="/pair/:code" element={<PairPage />} />
      <Route path="/tracker" element={<TrackerPage />} />

      <Route path="/home" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
      <Route path="/sites" element={<ProtectedRoute><SitesPage /></ProtectedRoute>} />
      <Route path="/sites/new" element={<ProtectedRoute><SiteEditPage /></ProtectedRoute>} />
      <Route path="/sites/:id" element={<ProtectedRoute><SiteEditPage /></ProtectedRoute>} />
      <Route path="/tasks" element={<ProtectedRoute><TasksPage /></ProtectedRoute>} />
      <Route path="/team" element={<ProtectedRoute><TeamPage /></ProtectedRoute>} />
      <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
      <Route path="/devices" element={<ProtectedRoute><DevicesPage /></ProtectedRoute>} />
      <Route path="/alerts" element={<ProtectedRoute><AlertsPage /></ProtectedRoute>} />
      <Route path="/marketplace" element={flags.marketplace ? <ProtectedRoute><MarketplacePage /></ProtectedRoute> : <Navigate to="/home" replace />} />
      <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />

      <Route path="/admin/signin" element={<AdminSignin />} />
      <Route path="/admin" element={<AdminRoute><OverviewPage /></AdminRoute>} />
      <Route path="/admin/orders" element={flags.marketplace ? <AdminRoute><OrdersPage /></AdminRoute> : <Navigate to="/admin" replace />} />
      <Route path="/admin/products" element={flags.marketplace ? <AdminRoute><ProductsPage /></AdminRoute> : <Navigate to="/admin" replace />} />
      <Route path="/admin/companies" element={<AdminRoute><CompaniesPage /></AdminRoute>} />
      <Route path="/admin/devices" element={<AdminRoute><AllDevicesPage /></AdminRoute>} />
      <Route path="/admin/sites" element={<AdminRoute><PlatformSitesPage /></AdminRoute>} />
      <Route path="/admin/users" element={<AdminRoute><PlatformUsersPage /></AdminRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}