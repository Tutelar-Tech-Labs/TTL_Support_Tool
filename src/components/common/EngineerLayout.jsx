import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function EngineerLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const userRole = localStorage.getItem("userRole");

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  const getCurrentPage = () => {
    const path = location.pathname;
    const tab = new URLSearchParams(location.search).get('tab');
    if (path === '/dashboard') return 'dashboard';
    if (path.startsWith('/engineer/projects') || path.startsWith('/engineer/pocs') || path.startsWith('/engineer/project-templates') || path.startsWith('/engineer/project-guidelines')) return 'projects-poc';
    if ((path === '/engineer/dashboard' || path === '/engineer/central') && tab === 'projects') return 'projects-poc';
    if (path === '/engineer/dashboard' || path === '/engineer/central' || path === '/admin/dashboard') return 'engineer-dashboard';
    if (path === '/sales/dashboard') return 'sales-dashboard';
    if (path === '/sales/create') return 'create-opportunity';
    if (path.startsWith('/sales/')) return 'create-opportunity'; // For editing too
    if (path === '/tickets/create') return 'create-ticket';
    if (path.startsWith('/tickets/')) return 'ticket-details';
    if (path === '/admin/register') return 'register-user';
    if (path.startsWith('/attendance')) return 'attendance';
    if (path.startsWith('/employee/reimbursement')) return 'employee/reimbursement';
    if (path === '/engineer/dashboard/profile') return 'profile';
    if (path.startsWith('/admin/reimbursement-approval')) return 'admin/reimbursement-approval';
    if (path === '/admin/activity') return 'admin/activity';
    if (path === '/leave/apply') return 'leave/apply';
    if (path === '/leave/my') return 'leave/my';
    if (path === '/admin/leave-approval') return 'admin/leave-approval';
    if (path === '/admin/attendance-approval') return 'admin/attendance-approval';
    if (path === '/admin/customers') return 'admin/customers';
    if (path === '/admin/employees') return 'admin/employees';
    if (path === '/holidays') return 'holidays';
    if (path === '/admin/holidays') return 'admin/holidays';
    if (path === '/compoff/my') return 'compoff/my';
    if (path === '/compoff/apply') return 'compoff/apply';
    if (path === '/admin/compoff-approval') return 'admin/compoff-approval';
    if (path === '/holiday-permission') return 'holiday-permission';
    if (path === '/admin/holiday-permission') return 'admin/holiday-permission';
    return 'engineer-dashboard';
  };

  const handleNavigate = (page) => {
    switch (page) {
      case 'dashboard':
        navigate('/dashboard');
        break;
      case 'engineer-dashboard':
        navigate('/engineer/dashboard');
        break;
      case 'projects-poc':
        navigate('/engineer/projects-pocs');
        break;
      case 'profile':
        navigate('/engineer/dashboard/profile');
        break;
      case 'sales-dashboard':
        navigate('/sales/dashboard');
        break;
      case 'create-opportunity':
        navigate('/sales/create');
        break;
      case 'create-ticket':
        navigate('/tickets/create');
        break;
      case 'admin-dashboard':
        navigate('/admin/dashboard'); // Placeholder
        break;
      case 'register-user':
        navigate('/admin/register');
        break;
      case 'attendance':
        if (userRole === 'admin') {
          navigate('/attendance/admin');
        } else {
          navigate('/attendance/dashboard');
        }
        break;
      case 'team-management':
        navigate('/admin/dashboard');
        break;
      case 'employee/reimbursement':
        navigate('/employee/reimbursement');
        break;
      case 'admin/reimbursement-approval':
        navigate('/admin/reimbursement-approval');
        break;
      case 'admin/activity':
        navigate('/admin/activity');
        break;
      case 'leave/my':
      case 'leave/apply':
      case 'admin/leave-approval':
      case 'admin/attendance-approval':
      case 'admin/customers':
      case 'admin/employees':
      case 'admin/assets':
      case 'holidays':
      case 'admin/holidays':
      case 'compoff/my':
      case 'compoff/apply':
      case 'admin/compoff-approval':
      case 'holiday-permission':
      case 'admin/holiday-permission':
        navigate(`/${page}`);
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-gradient-to-br from-slate-50 to-slate-100 dark:bg-servicenow">
      {/* Sidebar */}
      <Sidebar
        userRole={userRole}
        currentPage={getCurrentPage()}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />

      {/* Main content */}
      <main className="flex-1 overflow-x-hidden bg-gradient-to-br from-[#91C4A4]/10 via-slate-50 to-[#94BBE9]/10 dark:from-servicenow dark:via-servicenow dark:to-servicenow">
        {children}
      </main>
    </div>
  );
}
