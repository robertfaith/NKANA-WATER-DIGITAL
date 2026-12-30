import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import ProtectedRoute from "./ProtectedRoute";
import Dashboard from "../pages/Dashboard/Dashboard";
import Complaints from "../pages/Complaints/Complaints";
import ComplaintDetails from "../pages/ComplaintDetails/ComplaintDetails";
import AssignedToMe from "../pages/AssignedToMe/AssignedToMe";
import EscalatedComplaints from "../pages/EscalatedComplaints/EscalatedComplaints";
import InProgress from "../pages/InProgress/InProgress";
import BranchRanking from "../pages/BranchRanking/BranchRanking";
import OverdueComplaints from "../pages/OverdueComplaints/OverdueComplaints";
import ComplaintQueue from "../pages/Queues/ComplaintQueue";
import { queues } from "../pages/Queues/queues";
import CustomerSearch from "../pages/Customers/CustomerSearch";
import CustomerHistory from "../pages/Customers/CustomerHistory";
import Departments from "../pages/Departments/Departments";
import StaffManagement from "../pages/StaffManagement/StaffManagement";
import Reports from "../pages/Reports/Reports";
import SlaPerformance from "../pages/SlaPerformance/SlaPerformance";
import Notifications from "../pages/Notifications/Notifications";
import Roles from "../pages/SystemConfig/Roles";
import Categories from "../pages/SystemConfig/Categories";
import SlaSettings from "../pages/SystemConfig/SlaSettings";
import AuditLogs from "../pages/AuditLogs/AuditLogs";
import Settings from "../pages/Settings/Settings";
import Profile from "../pages/Profile/Profile";
import LoginLanding from "../pages/Auth/LoginLanding";
import LeakMap from "../pages/LeakMap/LeakMap";
import RegulatorReport from "../pages/RegulatorReport/RegulatorReport";
import Outages from "../pages/Outages/Outages";
import AccessRequests from "../pages/AccessRequests/AccessRequests";
import FieldJobs from "../pages/FieldJobs/FieldJobs";
import WaterApplications from "../pages/WaterApplications/WaterApplications";
import Directions from "../pages/Directions/Directions";
import ChangePassword from "../pages/Profile/ChangePassword";
import ForgotPassword from "../pages/Auth/ForgotPassword";
import NotFound from "../pages/NotFound";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginLanding />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />

          {/* Complaints */}
          <Route path="complaints" element={<Complaints />} />
          <Route path="complaints/:id" element={<ComplaintDetails />} />
          <Route path="assigned-to-me" element={<AssignedToMe />} />
          <Route path="escalated-complaints" element={<EscalatedComplaints />} />
          <Route path="in-progress" element={<InProgress />} />
          <Route path="overdue-complaints" element={<OverdueComplaints />} />
          <Route path="branch-ranking" element={<BranchRanking />} />
          {queues.map((queue) => (
            <Route
              key={queue.path}
              path={queue.path}
              element={<ComplaintQueue key={queue.path} queue={queue} />}
            />
          ))}

          <Route path="change-password" element={<ChangePassword />} />
          <Route path="my-jobs" element={<FieldJobs />} />
          <Route path="directions" element={<Directions />} />
          <Route path="leak-map" element={<LeakMap />} />
          <Route path="regulator-report" element={<RegulatorReport />} />

          {/* Customers */}
          <Route path="applications/*" element={<WaterApplications />} />
          <Route path="outages" element={<Outages />} />
          <Route path="access-requests" element={<AccessRequests />} />
          <Route path="customers" element={<CustomerSearch />} />
          <Route
            path="account-verification"
            element={
              <CustomerSearch
                key="verify"
                title="Account Verification"
                subtitle="Check a customer's account details and complaint history"
              />
            }
          />
          <Route path="customer-history" element={<CustomerHistory />} />
          <Route path="customer-history/:account" element={<CustomerHistory />} />

          {/* People and reports */}
          <Route path="departments" element={<Departments />} />
          <Route path="staff" element={<StaffManagement />} />
          <Route path="reports" element={<Reports key="reports" />} />
          <Route
            path="department-reports"
            element={
              <Reports
                key="department-reports"
                title="Department Reports"
                subtitle="How each department is handling its complaints"
                byDepartment
              />
            }
          />
          <Route
            path="management-reports"
            element={
              <Reports
                key="management-reports"
                title="Management Reports"
                subtitle="Complaint performance across the company"
              />
            }
          />
          <Route
            path="complaint-trends"
            element={
              <Reports
                key="complaint-trends"
                title="Complaint Trends"
                subtitle="What customers are reporting, and how it changes over time"
                view="trends"
              />
            }
          />
          <Route
            path="department-performance"
            element={
              <Reports
                key="department-performance"
                title="Department Performance"
                subtitle="Workload and results by department and staff member"
                view="departments"
              />
            }
          />
          <Route path="sla-performance" element={<SlaPerformance />} />

          {/* System and account */}
          <Route path="roles" element={<Roles />} />
          <Route path="categories" element={<Categories />} />
          <Route path="sla" element={<SlaSettings />} />
          <Route path="audit-logs" element={<AuditLogs />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default AppRoutes;
