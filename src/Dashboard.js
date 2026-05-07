import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { logoutApi } from './api/auth';

const Dashboard = () => {
  const navigate = useNavigate();
  const { currentUser, setCurrentUser } = useAuth();

  const handleLogout = async () => {
    try {
      await logoutApi();
      setCurrentUser(null);
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  return (
    <>
      {/* Header */}
      <header className="bg-success text-white py-4 position-relative">
        <div className="container d-flex justify-content-between align-items-center">
          <h1 className="mb-0">Welcome to Hunyani Employee Portal</h1>
          <div className="d-flex align-items-center">
            <span className="me-3">{currentUser?.email}</span>
            <button 
              className="btn btn-success" 
              style={{ backgroundColor: '#388e3c' }}
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
        <div className="position-absolute bottom-0 start-0 w-100" style={{ height: '5px', backgroundColor: '#388e3c' }}></div>
      </header>
      
      {/* Main Content */}
      <div className="container py-4">
        <div className="row g-4">
          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="dashboard" 
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Leave Requests</h2>
                <p>Track and Manage to employees leave requests.</p>
                <Link to="/manage-leave-requests" className="btn btn-success mt-2">View Requests</Link>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="documentManagement"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Document Management</h2>
                <p>Access and manage your documents easily.</p>
                <Link to="/document-management" className="btn btn-success mt-2">View Documents</Link>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="createEmployee"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Create Employees</h2>
                <p>Add new employees to the system.</p>
                <div className="d-flex flex-wrap gap-2">
                  <Link to="/create-employee" className="btn btn-success mt-2">Create Employee</Link>
                  <Link to="/manage-employees" className="btn btn-success mt-2">Manage Employees</Link>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="reportingAnalytics"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Reporting & Analytics</h2>
                <p>View detailed performance reports.</p>
                <Link to="/analytics" className="btn btn-success mt-2">View Analytics</Link>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="helpDesk"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Suggestion Box</h2>
                <p>We value your feedback! Share your suggestions or ideas with us</p>
                <Link to="/help-desk" className="btn btn-success mt-2">Submit Suggestion</Link>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="notices"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Notices</h2>
                <p>View and create company notices.</p>
                <Link to="/make-notices" className="btn btn-success mt-2">Manage Notices</Link>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="eventsPlanning"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Events Planning</h2>
                <p>Plan and manage company events and activities.</p>
                <Link to="/events-planning" className="btn btn-success mt-2">Manage Events</Link>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="setQuiz"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Set Quiz</h2>
                <p>Create and manage training quizzes for employees.</p>
                <button onClick={() => navigate('/set-quiz')} className="btn btn-success mt-2">Manage Quizzes</button>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-4">
            <div className="card h-100 rounded-3 shadow" id="manageLeaves"
                 style={{ transition: 'transform 0.3s' }}
                 onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                 onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
              <div className="card-body">
                <h2 className="text-success">Manage Leaves</h2>
                <p>Allocate and manage employee leave days for individuals or in bulk.</p>
                <Link to="/manage-leaves" className="btn btn-success mt-2">Manage Leaves</Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-success text-white py-3 text-center">
        <p className="mb-0">&copy; 2025 Hunyani Paper and Packaging. All Rights Reserved.</p>
        <div className="mt-2">
          <Link to="/test-quiz" className="text-white">Test Quiz Navigation</Link>
        </div>
      </footer>
    </>
  );
};

export default Dashboard;