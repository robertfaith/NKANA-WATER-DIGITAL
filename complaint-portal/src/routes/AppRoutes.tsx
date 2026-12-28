
import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import Dashboard from "../pages/Dashboard/Dashboard";
import Complaints from "../pages/Complaints/Complaints";
import ComplaintDetails from "../pages/ComplaintDetails/ComplaintDetails";
import AssignedToMe from "../pages/AssignedToMe/AssignedToMe";
import EscalatedComplaints from "../pages/EscalatedComplaints/EscalatedComplaints";
import InProgress from "../pages/InProgress/InProgress";
import Departments from "../pages/Departments/Departments";
import StaffManagement from "../pages/StaffManagement/StaffManagement";
import Reports from "../pages/Reports/Reports";
import Notifications from "../pages/Notifications/Notifications";
import Settings from "../pages/Settings/Settings";
import LoginLanding from "../pages/Auth/LoginLanding";
import SidebarPlaceholder from "../pages/SidebarPlaceholder";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginLanding />} />

      <Route path="/" element={<DashboardLayout />}>
        <Route index element={<Navigate to="/login" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="complaints" element={<Complaints />} />
        <Route path="complaints/:id" element={<ComplaintDetails />} />
        <Route path="assigned-to-me" element={<AssignedToMe />} />
        <Route path="escalated-complaints" element={<EscalatedComplaints />} />
        <Route path="in-progress" element={<InProgress />} />
        <Route path="departments" element={<Departments />} />
        <Route path="staff" element={<StaffManagement />} />
        <Route path="reports" element={<Reports />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<SidebarPlaceholder />} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;