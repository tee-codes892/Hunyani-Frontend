import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { logoutApi } from './api/auth';

const itemStyle = {
  padding: '15px 20px',
  cursor: 'pointer',
  transition: 'background-color 0.2s',
};

const RoleSidebar = ({ activeKey = '' }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const role = (currentUser?.role || 'employee').toLowerCase();

  const go = (path) => {
    if (path === '/profile') {
      navigate('/employee-dashboard', { state: { activeSection: 'profile' } });
      return;
    }
    navigate(path);
  };

  const homePath = role === 'hr' ? '/dashboard' : '/employee-dashboard';

  const menu = role === 'hr'
    ? [
        { key: 'home', label: 'Home', icon: 'bi-house-door', path: '/dashboard' },
        { key: 'leave-approvals', label: 'Leave Requests', icon: 'bi-calendar-minus', path: '/manage-leave-requests' },
        { key: 'document-management', label: 'Document Management', icon: 'bi-folder2-open', path: '/document-management' },
        { key: 'create-employee', label: 'Create Employee', icon: 'bi-person-plus', path: '/create-employee' },
        { key: 'employee-records', label: 'Manage Employees', icon: 'bi-people', path: '/manage-employees' },
        { key: 'analytics', label: 'Reporting & Analytics', icon: 'bi-bar-chart', path: '/analytics' },
        { key: 'help-desk', label: 'Suggestion Box', icon: 'bi-chat-left-text', path: '/help-desk' },
        { key: 'notices', label: 'Manage Notices', icon: 'bi-bell', path: '/make-notices' },
        { key: 'events', label: 'Events Planning', icon: 'bi-calendar-event', path: '/events-planning' },
        { key: 'set-quiz', label: 'Set Quiz', icon: 'bi-question-circle', path: '/set-quiz' },
        { key: 'manage-leaves', label: 'Manage Leaves', icon: 'bi-journal-check', path: '/manage-leaves' },
      ]
    : [
        { key: 'home', label: 'Home', icon: 'bi-house-door', path: homePath },
        { key: 'leave-requests', label: 'Leave Requests', icon: 'bi-calendar-minus', path: '/leave-requests' },
        ...(role === 'hod' || role === 'wages'
          ? [{ key: 'leave-approvals', label: 'Leave Approvals', icon: 'bi-check2-square', path: '/manage-leave-requests' }]
          : []),
        ...(role === 'hod' || role === 'wages'
          ? [{ key: 'employee-records', label: 'Employee Records', icon: 'bi-people', path: '/manage-employees' }]
          : []),
        { key: 'chat', label: 'Chat', icon: 'bi-chat', path: '/employee-chat' },
        { key: 'notices', label: 'Notices', icon: 'bi-bell', path: '/notices' },
        { key: 'quiz', label: 'View Quizes', icon: 'bi-question-circle', path: '/view-quiz' },
        { key: 'profile', label: 'My Profile', icon: 'bi-person', path: '/profile' },
      ];

  return (
    <div style={{ width: 250, background: '#4caf50', color: 'white', padding: '20px 0' }}>
      <div className="d-flex justify-content-center mb-4 mt-2">
        <h4>Hunyani Portal</h4>
      </div>

      {menu.map((item) => (
        <div
          key={item.key}
          style={{ ...itemStyle, backgroundColor: activeKey === item.key ? '#388e3c' : undefined }}
          onClick={() => go(item.path)}
          onMouseEnter={(e) => { if (activeKey !== item.key) e.currentTarget.style.backgroundColor = '#388e3c'; }}
          onMouseLeave={(e) => { if (activeKey !== item.key) e.currentTarget.style.backgroundColor = 'transparent'; }}
        >
          <i className={`bi ${item.icon}`} style={{ marginRight: 10 }} /> {item.label}
        </div>
      ))}

      <div style={itemStyle} onClick={async () => { await logoutApi(); window.location.replace('/login'); }}>
        <i className="bi bi-box-arrow-right" style={{ marginRight: 10 }} /> Logout
      </div>
    </div>
  );
};

export default RoleSidebar;

