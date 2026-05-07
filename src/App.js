import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Dashboard from './Dashboard';
import Login from './Login';
import Register from './Register';
import ProtectedRoute from './ProtectedRoute';
import { AuthProvider } from './AuthContext';
import HCreateLogin from './HCreateLogin';
import LeaveRequests from './LeaveRequests';
import DocumentManagement from './DocumentManagement';
import CreateEmployee from './CreateEmployee';
import ManageEmployees from './ManageEmployees';
import ManageLeaveRequests from './ManageLeaveRequests';
import EmployeeDash from './EmployeeDash';
import SetEmployeePassword from './SetEmployeePassword';
import ApiHealthCheck from './ApiHealthCheck';
import EmployeeChangePassword from './EmployeeChangePassword';
import HelpDesk from './HelpDesk';
import EmployeeChat from './EmployeeChat';
import MakeNotices from './MakeNotices';
import NoticesView from './NoticesView';
import Analytics from './Analytics';
import EventsPlanning from './EventsPlanning';
import AllEvents from './AllEvents';
import SetQuiz from './SetQuiz';
import TestQuizRedirect from './TestQuizRedirect';
import ViewQuiz from './ViewQuiz';
import TakeQuiz from './TakeQuiz';
import LandingPage from './LandingPage';
import ManageLeaves from './ManageLeaves';
import FirstLoginFlow from './FirstLoginFlow';
import EmployeeDetails from './EmployeeDetails';
import ContractDetails from './ContractDetails';
import EmployeeContracts from './EmployeeContracts';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/verify-code" element={<FirstLoginFlow />} />
          <Route path="/first-login" element={<Navigate to="/verify-code" replace />} />
          <Route path="/register" element={<Register />} />
          <Route path="/set-password" element={<FirstLoginFlow />} />
          <Route path="/set-employee-password" element={<SetEmployeePassword />} />
          <Route path="/api-health" element={<ApiHealthCheck />} />
          <Route path="/firebase-verify" element={<ApiHealthCheck />} />
          <Route path="/ss" element={<HCreateLogin/>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/employee-dashboard" element={<EmployeeDash />} />
            <Route path="/change-password" element={<EmployeeChangePassword />} />
            <Route path="/leave-requests" element={<LeaveRequests />} />
            <Route path="/manage-leave-requests" element={<ManageLeaveRequests />} />
            <Route path="/document-management" element={<DocumentManagement />} />
            <Route path="/create-employee" element={<CreateEmployee />} />
            <Route path="/manage-employees" element={<ManageEmployees />} />
            <Route path="/employees/:id" element={<EmployeeDetails />} />
            <Route path="/employees/:id/contracts" element={<EmployeeContracts />} />
            <Route path="/contracts/:id" element={<ContractDetails />} />
            <Route path="/help-desk" element={<HelpDesk />} />
            <Route path="/employee-chat" element={<EmployeeChat />} />
            <Route path="/make-notices" element={<MakeNotices />} />
            <Route path="/notices" element={<NoticesView />} />
            <Route path="/notices/:noticeId" element={<NoticesView />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/events-planning" element={<EventsPlanning />} />
            <Route path="/events" element={<AllEvents />} />
            <Route path="/set-quiz" element={<SetQuiz />} />
            <Route path="/test-quiz" element={<TestQuizRedirect />} />
            <Route path="/view-quiz" element={<ViewQuiz />} />
            <Route path="/quiz/:quizId" element={<TakeQuiz />} />
            <Route path="/manage-leaves" element={<ManageLeaves />} />
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
