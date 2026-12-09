import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { VideolabProvider } from './lib/videolabStore';
import { GlobalConfirmDialog, ToastStack } from './components/videolab/ui';
import AdminLayout from './components/videolab/AdminLayout';
import PortalHub from './pages/PortalHub';
import Dashboard from './pages/admin/Dashboard';
import Employees from './pages/admin/Employees';
import Accounts from './pages/admin/Accounts';
import Clients from './pages/admin/Clients';
import Projects from './pages/admin/Projects';
import Tasks from './pages/admin/Tasks';
import TaskMonitor from './pages/admin/TaskMonitor';
import Productivity from './pages/admin/Productivity';
import Attendance from './pages/admin/Attendance';
import Breaks from './pages/admin/Breaks';
import Payroll from './pages/admin/Payroll';
import Leave from './pages/admin/Leave';
import Devices from './pages/admin/Devices';
import SystemControl from './pages/admin/SystemControl';
import Reports from './pages/admin/Reports';
import Notifications from './pages/admin/Notifications';
import Audit from './pages/admin/Audit';
import SettingsPage from './pages/admin/SettingsPage';
import EditorDesktop from './pages/editor/EditorDesktop';
import OwnerIOS from './pages/owner/OwnerIOS';

export default function App() {
  return (
    <VideolabProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/portal" element={<PortalHub />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="employees" element={<Employees />} />
            <Route path="accounts" element={<Accounts />} />
            <Route path="clients" element={<Clients />} />
            <Route path="projects" element={<Projects />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="task-monitor" element={<TaskMonitor />} />
            <Route path="productivity" element={<Productivity />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="breaks" element={<Breaks />} />
            <Route path="payroll" element={<Payroll />} />
            <Route path="leave" element={<Leave />} />
            <Route path="devices" element={<Devices />} />
            <Route path="system-control" element={<SystemControl />} />
            <Route path="reports" element={<Reports />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="audit" element={<Audit />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="/editor" element={<EditorDesktop />} />
          <Route path="/owner" element={<OwnerIOS />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </HashRouter>
      <GlobalConfirmDialog />
      <ToastStack />
    </VideolabProvider>
  );
}
