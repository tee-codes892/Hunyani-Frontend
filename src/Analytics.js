import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { logoutApi } from './api/auth';
import { getAnalyticsSummary } from './api/analytics';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';

// Register ChartJS components
ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Analytics = () => {
  const navigate = useNavigate();
  const { currentUser, setCurrentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [employeeStats, setEmployeeStats] = useState({
    totalEmployees: 0,
    byDepartment: {},
    byEmploymentType: {}
  });
  const [leaveStats, setLeaveStats] = useState({
    totalRequests: 0,
    byStatus: {},
    byType: {}
  });
  const [documentStats, setDocumentStats] = useState({
    totalDocuments: 0,
    byCategory: {}
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const summary = await getAnalyticsSummary();
        await fetchEmployeeStats(summary);
        await fetchLeaveStats(summary);
        await fetchDocumentStats(summary);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching analytics data:', err);
        setError('Failed to load analytics data. Please try again later.');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const fetchEmployeeStats = async (summary) => {
    const em = summary.employees || {};
    setEmployeeStats({
      totalEmployees: em.total ?? 0,
      byDepartment: em.byDepartment || {},
      byEmploymentType: em.byEmploymentType || {},
    });
  };

  const fetchLeaveStats = async (summary) => {
    const lr = summary.leaveRequests || {};
    setLeaveStats({
      totalRequests: lr.total ?? 0,
      byStatus: lr.byStatus || {},
      byType: lr.byType || {},
    });
  };

  const fetchDocumentStats = async (summary) => {
    const d = summary.documents || {};
    setDocumentStats({
      totalDocuments: d.total ?? 0,
      byCategory: d.byCategory || {},
    });
  };

  const handleLogout = async () => {
    try {
      await logoutApi();          // clears token internally
      window.location.replace('/login'); // hard reload: resets history & state
    } catch (error) {
      console.error('Failed to log out', error);
      window.location.replace('/login'); // force logout even on error
    }
  };

  // Prepare chart data
  const departmentChartData = {
    labels: Object.keys(employeeStats.byDepartment),
    datasets: [
      {
        label: 'Employees by Department',
        data: Object.values(employeeStats.byDepartment),
        backgroundColor: [
          'rgba(255, 99, 132, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(153, 102, 255, 0.6)',
          'rgba(255, 159, 64, 0.6)',
          'rgba(199, 199, 199, 0.6)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const leaveStatusChartData = {
    labels: Object.keys(leaveStats.byStatus),
    datasets: [
      {
        label: 'Leave Requests by Status',
        data: Object.values(leaveStats.byStatus),
        backgroundColor: [
          'rgba(255, 206, 86, 0.6)', // Pending
          'rgba(75, 192, 192, 0.6)',  // Approved
          'rgba(255, 99, 132, 0.6)',  // Rejected
        ],
        borderWidth: 1,
      },
    ],
  };

  const leaveTypeChartData = {
    labels: Object.keys(leaveStats.byType),
    datasets: [
      {
        label: 'Leave Requests by Type',
        data: Object.values(leaveStats.byType),
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      },
    ],
  };

  if (loading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3">Loading analytics data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
        <button
          className="btn btn-success"
          onClick={() => navigate('/dashboard')}
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <header className="bg-success text-white py-4 position-relative">
        <div className="container d-flex justify-content-between align-items-center">
          <h1 className="mb-0">Reporting & Analytics</h1>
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
        <div className="mb-4">
          <Link to="/dashboard" className="btn btn-outline-success">
            <i className="bi bi-arrow-left"></i> Back to Dashboard
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="row mb-4">
          <div className="col-md-4">
            <div className="card h-100 border-success shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-success">Total Employees</h5>
                <h2 className="display-4 fw-bold">{employeeStats.totalEmployees}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 border-success shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-success">Leave Requests</h5>
                <h2 className="display-4 fw-bold">{leaveStats.totalRequests}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 border-success shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-success">Documents</h5>
                <h2 className="display-4 fw-bold">{documentStats.totalDocuments}</h2>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="row g-4">
          {/* Employee Distribution by Department */}
          <div className="col-md-6">
            <div className="card h-100 shadow-sm">
              <div className="card-body">
                <h5 className="card-title text-success mb-3">Employee Distribution by Department</h5>
                <div style={{ height: '300px' }}>
                  {Object.keys(employeeStats.byDepartment).length > 0 ? (
                    <Pie
                      data={departmentChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                      }}
                    />
                  ) : (
                    <p className="text-center text-muted">No department data available</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Leave Requests by Status */}
          <div className="col-md-6">
            <div className="card h-100 shadow-sm">
              <div className="card-body">
                <h5 className="card-title text-success mb-3">Leave Requests by Status</h5>
                <div style={{ height: '300px' }}>
                  {Object.keys(leaveStats.byStatus).length > 0 ? (
                    <Pie
                      data={leaveStatusChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                      }}
                    />
                  ) : (
                    <p className="text-center text-muted">No leave status data available</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Leave Requests by Type */}
          <div className="col-md-12">
            <div className="card h-100 shadow-sm">
              <div className="card-body">
                <h5 className="card-title text-success mb-3">Leave Requests by Type</h5>
                <div style={{ height: '300px' }}>
                  {Object.keys(leaveStats.byType).length > 0 ? (
                    <Bar
                      data={leaveTypeChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                          y: {
                            beginAtZero: true,
                            ticks: {
                              precision: 0
                            }
                          }
                        }
                      }}
                    />
                  ) : (
                    <p className="text-center text-muted">No leave type data available</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Additional Analytics: Salary Distribution */}
          <div className="col-md-12">
            <div className="card h-100 shadow-sm">
              <div className="card-body">
                <h5 className="card-title text-success mb-3">More Analytics</h5>
                <div className="row">
                  <div className="col-md-6">
                    <div className="card mb-3">
                      <div className="card-body">
                        <h6>Top Departments by Headcount</h6>
                        <ul className="list-group list-group-flush">
                          {Object.entries(employeeStats.byDepartment)
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 3)
                            .map(([dept, count], index) => (
                              <li key={index} className="list-group-item d-flex justify-content-between align-items-center">
                                {dept}
                                <span className="badge bg-success rounded-pill">{count}</span>
                              </li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="card">
                      <div className="card-body">
                        <h6>Popular Leave Types</h6>
                        <ul className="list-group list-group-flush">
                          {Object.entries(leaveStats.byType)
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 3)
                            .map(([type, count], index) => (
                              <li key={index} className="list-group-item d-flex justify-content-between align-items-center">
                                {type}
                                <span className="badge bg-success rounded-pill">{count}</span>
                              </li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-success text-white py-3 text-center mt-5">
        <p className="mb-0">&copy; 2025 Hunyani Paper and Packaging. All Rights Reserved.</p>
      </footer>
    </>
  );
};

export default Analytics; 