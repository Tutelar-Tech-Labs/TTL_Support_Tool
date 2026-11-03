import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from 'react-hot-toast';

import LoginPage from "./components/auth/LoginPage";
import SignupPage from "./components/auth/SignupPage";
import EngineerDashboard from "./components/engineer/EngineerDashboard";
import EngineerCentral from "./components/engineer/EngineerCentral";
import TicketCreationForm from "./components/tickets/TicketCreationForm";
import TicketDetailsView from "./components/tickets/TicketDetailsView";
import AdminDashboard from "./components/admin/AdminDashboard";
import SalesDashboard from "./components/sales/SalesDashboard";
import SalesOpportunityView from "./components/sales/SalesOpportunityView";
import EngineerLayout from "./components/common/EngineerLayout";
import CustomerManagement from "./pages/admin/CustomerManagement";
import CustomerDashboard from "./pages/admin/CustomerDashboard";
import CustomerDetailDashboard from "./pages/admin/CustomerDetailDashboard";
import EmployeeManagement from "./pages/admin/EmployeeManagement";
import AdminAssetManagement from "./modules/assets/pages/AdminAssetManagement";
// Attendance Module Imports
import AttendanceEmployeeDashboard from "./modules/attendance/pages/EmployeeDashboard";
import AttendanceAdminDashboard from "./modules/attendance/pages/AdminDashboard";
import Profile from "./components/profile/Profile"; // Updated import
import AdminEmployeeDetail from "./modules/attendance/pages/AdminEmployeeDetail";
import EmployeeClaimPage from "./modules/reimbursement/pages/EmployeeClaimPage";
import AdminReimbursementPage from "./modules/reimbursement/pages/AdminReimbursementPage";
import AdminActivityPage from "./modules/attendance/pages/AdminActivityPage";
import ApplyLeave from "./modules/attendance/pages/ApplyLeave";
import MyLeaves from "./modules/attendance/pages/MyLeaves";
import AdminLeaveList from "./modules/attendance/pages/AdminLeaveList";
import AdminRegularizationList from "./modules/attendance/pages/AdminRegularizationList";
import HolidayCalendar from "./modules/attendance/pages/HolidayCalendar";
import AdminHolidayPage from "./modules/attendance/pages/AdminHolidayPage";
import ApplyCompOff from "./modules/attendance/pages/ApplyCompOff";
import MyCompOff from "./modules/attendance/pages/MyCompOff";
import AdminCompOffPage from "./modules/attendance/pages/AdminCompOffPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import WorkspacesPage from "./modules/projects/pages/WorkspacesPage";
import ProjectsPage  from "./modules/projects/pages/ProjectsPage";
import WorkItemsPage from "./modules/projects/pages/WorkItemsPage";
import WorkItemDetailPage from "./modules/projects/pages/WorkItemDetailPage";
import MyWorkPage     from "./modules/projects/pages/MyWorkPage";
import ProjectSettingsPage from "./modules/projects/pages/ProjectSettingsPage";
import CyclesPage from "./modules/projects/pages/CyclesPage";
import CycleDetailPage from "./modules/projects/pages/CycleDetailPage";
// Project & POC Tracker (template-based) Module Imports
import ProjectListPage from "./modules/projectTracker/pages/ProjectListPage";
import ProjectsPocsHubPage from "./modules/projectTracker/pages/ProjectsPocsHubPage";
import CreateProjectPage from "./modules/projectTracker/pages/CreateProjectPage";
import ProjectWorkspacePage from "./modules/projectTracker/pages/ProjectWorkspacePage";
import TemplateListPage from "./modules/projectTracker/pages/TemplateListPage";
import ProjectGuidelinesPage from "./modules/projectTracker/pages/ProjectGuidelinesPage";
import TemplateEditorPage from "./modules/projectTracker/pages/TemplateEditorPage";

function RoleDashboard() {
  const userRole = localStorage.getItem("userRole");
  return userRole === "admin" ? <AdminDashboard /> : <EngineerDashboard />;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        
        <Route path="/admin/customers" element={
          <ProtectedRoute roles={['admin', 'engineer']}>
            <CustomerDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/admin/customers/manage" element={
          <ProtectedRoute roles={['admin', 'engineer']}>
            <CustomerManagement />
          </ProtectedRoute>
        } />

        <Route path="/admin/customers/:id" element={
          <ProtectedRoute roles={['admin', 'engineer']}>
            <CustomerDetailDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/admin/employees" element={
          <ProtectedRoute roles={['admin']}>
            <EmployeeManagement />
          </ProtectedRoute>
        } />
        
        <Route path="/admin/assets" element={
          <ProtectedRoute roles={['admin']}>
            <AdminAssetManagement />
          </ProtectedRoute>
        } />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <RoleDashboard />
          </ProtectedRoute>
        } />
        <Route path="/engineer/dashboard" element={
          <ProtectedRoute>
            <EngineerCentral />
          </ProtectedRoute>
        } />
        <Route path="/engineer/central" element={
          <ProtectedRoute>
            <EngineerCentral />
          </ProtectedRoute>
        } />
        <Route path="/engineer/dashboard/profile" element={
          <ProtectedRoute>
            <EngineerLayout>
              <Profile />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/dashboard" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerCentral />
          </ProtectedRoute>
        } />
        <Route path="/tickets/create" element={
          <ProtectedRoute>
            <TicketCreationForm />
          </ProtectedRoute>
        } />
        <Route path="/tickets/:id" element={
          <ProtectedRoute>
            <TicketDetailsView />
          </ProtectedRoute>
        } />

        <Route path="/sales/dashboard" element={
          <ProtectedRoute roles={['sales']}>
            <SalesDashboard />
          </ProtectedRoute>
        } />
        <Route path="/sales/create" element={
          <ProtectedRoute roles={['sales']}>
            <SalesOpportunityView />
          </ProtectedRoute>
        } />
        <Route path="/sales/:id" element={
          <ProtectedRoute roles={['sales']}>
            <SalesOpportunityView />
          </ProtectedRoute>
        } />

        {/* Attendance Routes */}
        <Route path="/attendance" element={<Navigate to="/attendance/dashboard" />} />
        <Route path="/attendance/dashboard" element={
          <ProtectedRoute>
            <EngineerLayout>
              <AttendanceEmployeeDashboard />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/attendance/admin" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AttendanceAdminDashboard />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        {/* Profile removed from attendance routes */}
        <Route path="/attendance/admin/employees/:id" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AdminEmployeeDetail />
            </EngineerLayout>
          </ProtectedRoute>
        } />

        {/* Reimbursement Routes */}
        <Route path="/employee/reimbursement" element={
          <ProtectedRoute>
            <EngineerLayout>
              <EmployeeClaimPage />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/reimbursement-approval" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AdminReimbursementPage />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/activity" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AdminActivityPage />
            </EngineerLayout>
          </ProtectedRoute>
        } />

        {/* Leave Routes */}
        <Route path="/leave/apply" element={
          <ProtectedRoute>
            <EngineerLayout>
              <ApplyLeave />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/leave/my" element={
          <ProtectedRoute>
            <EngineerLayout>
              <MyLeaves />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/leave-approval" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AdminLeaveList />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/attendance-approval" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AdminRegularizationList />
            </EngineerLayout>
          </ProtectedRoute>
        } />

        {/* Holiday Routes */}
        <Route path="/holidays" element={
          <ProtectedRoute>
            <EngineerLayout>
              <HolidayCalendar />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/holidays" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AdminHolidayPage />
            </EngineerLayout>
          </ProtectedRoute>
        } />

        {/* Comp Off Routes */}
        <Route path="/compoff/apply" element={
          <ProtectedRoute>
            <EngineerLayout>
              <ApplyCompOff />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/compoff/my" element={
          <ProtectedRoute>
            <EngineerLayout>
              <MyCompOff />
            </EngineerLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/compoff-approval" element={
          <ProtectedRoute roles={['admin']}>
            <EngineerLayout>
              <AdminCompOffPage />
            </EngineerLayout>
          </ProtectedRoute>
        } />

        {/* Project Management Routes */}
        <Route path="/pm" element={
          <ProtectedRoute>
            <WorkspacesPage />
          </ProtectedRoute>
        } />
        <Route path="/pm/my-work" element={
          <ProtectedRoute>
            <MyWorkPage />
          </ProtectedRoute>
        } />
        <Route path="/pm/:wsId/projects" element={
          <ProtectedRoute>
            <ProjectsPage />
          </ProtectedRoute>
        } />
        <Route path="/pm/:wsId/projects/:pid/work-items" element={
          <ProtectedRoute>
            <WorkItemsPage />
          </ProtectedRoute>
        } />
        <Route path="/pm/:wsId/projects/:pid/work-items/:iid" element={
          <ProtectedRoute>
            <WorkItemDetailPage />
          </ProtectedRoute>
        } />
        <Route path="/pm/:wsId/projects/:pid/settings" element={
          <ProtectedRoute>
            <ProjectSettingsPage />
          </ProtectedRoute>
        } />
        <Route path="/pm/:wsId/projects/:pid/cycles" element={
          <ProtectedRoute>
            <CyclesPage />
          </ProtectedRoute>
        } />
        <Route path="/pm/:wsId/projects/:pid/cycles/:cycleId" element={
          <ProtectedRoute>
            <CycleDetailPage />
          </ProtectedRoute>
        } />

        {/* Project & POC Tracker (template-based) Routes */}
        <Route path="/engineer/projects-pocs" element={
          <ProtectedRoute>
            <ProjectsPocsHubPage />
          </ProtectedRoute>
        } />
        <Route path="/engineer/project-templates" element={
          <ProtectedRoute>
            <TemplateListPage />
          </ProtectedRoute>
        } />
        <Route path="/engineer/project-templates/:id" element={
          <ProtectedRoute>
            <TemplateEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/engineer/project-guidelines" element={
          <ProtectedRoute>
            <ProjectGuidelinesPage />
          </ProtectedRoute>
        } />
        <Route path="/engineer/projects" element={
          <ProtectedRoute>
            <ProjectListPage />
          </ProtectedRoute>
        } />
        <Route path="/engineer/projects/new" element={
          <ProtectedRoute>
            <CreateProjectPage type="project" />
          </ProtectedRoute>
        } />
        <Route path="/engineer/projects/:id" element={
          <ProtectedRoute>
            <ProjectWorkspacePage type="project" />
          </ProtectedRoute>
        } />
        <Route path="/engineer/pocs" element={<Navigate to="/engineer/projects" replace />} />
        <Route path="/engineer/pocs/new" element={
          <ProtectedRoute>
            <CreateProjectPage type="poc" />
          </ProtectedRoute>
        } />
        <Route path="/engineer/pocs/:id" element={
          <ProtectedRoute>
            <ProjectWorkspacePage type="poc" />
          </ProtectedRoute>
        } />

      </Routes>
      <Toaster position="top-right" />
    </>
  );
}
