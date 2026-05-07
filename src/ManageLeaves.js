import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listEmployees, updateEmployee } from './api/employees';
import { bulkAllocate, individualAllocate } from './api/leaveAllocations';
import Swal from 'sweetalert2';

const ManageLeaves = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bulkLeaves, setBulkLeaves] = useState({
    days: 5,
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [individualLeave, setIndividualLeave] = useState({
    days: 0,
    reason: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const employeesList = (await listEmployees()).map((emp) => ({
        ...emp,
        leaveBalance: emp.leaveBalance ?? 0,
      }));
      
      setEmployees(employeesList);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching employees:', error);
      setLoading(false);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to fetch employees',
        icon: 'error',
        confirmButtonColor: '#d33'
      });
    }
  };

  const handleBulkInputChange = (e) => {
    const { name, value } = e.target;
    setBulkLeaves(prev => ({
      ...prev,
      [name]:
        name === 'days'
          ? (value === '' ? '' : parseFloat(value))
          : name === 'month' || name === 'year'
            ? parseInt(value, 10)
            : value
    }));
  };

  const handleIndividualInputChange = (e) => {
    const { name, value } = e.target;
    setIndividualLeave(prev => ({
      ...prev,
      [name]:
        name === 'days'
          ? (value === '' ? '' : parseFloat(value))
          : name === 'month' || name === 'year'
            ? parseInt(value, 10)
            : value
    }));
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const assignBulkLeaves = async () => {
    try {
      if (!bulkLeaves.days || bulkLeaves.days <= 0) {
        Swal.fire({
          title: 'Invalid Input',
          text: 'Please enter a valid number of days',
          icon: 'warning',
          confirmButtonColor: '#28a745'
        });
        return;
      }

      const result = await Swal.fire({
        title: 'Confirm Bulk Leave Assignment',
        text: `You are about to assign ${bulkLeaves.days} leave days to all employees for ${getMonthName(bulkLeaves.month)} ${bulkLeaves.year}. Continue?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, assign leaves'
      });

      if (result.isConfirmed) {
        setLoading(true);

        await bulkAllocate({
          days: bulkLeaves.days,
          month: bulkLeaves.month,
          year: bulkLeaves.year,
        });

        await fetchEmployees();
        
        Swal.fire({
          title: 'Success!',
          text: `${bulkLeaves.days} leave days have been assigned to all employees for ${getMonthName(bulkLeaves.month)} ${bulkLeaves.year}`,
          icon: 'success',
          confirmButtonColor: '#28a745'
        });
      }
    } catch (error) {
      console.error('Error assigning bulk leaves:', error);
      setLoading(false);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to assign leave days',
        icon: 'error',
        confirmButtonColor: '#d33'
      });
    }
  };

  const openEmployeeLeaveModal = (employee) => {
    setSelectedEmployee(employee);
    setIndividualLeave({
      days: 0,
      reason: '',
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    });
  };

  const closeEmployeeLeaveModal = () => {
    setSelectedEmployee(null);
  };

  const assignIndividualLeave = async () => {
    try {
      if (!individualLeave.days || individualLeave.days <= 0) {
        Swal.fire({
          title: 'Invalid Input',
          text: 'Please enter a valid number of days',
          icon: 'warning',
          confirmButtonColor: '#28a745'
        });
        return;
      }

      const result = await Swal.fire({
        title: 'Confirm Leave Assignment',
        text: `You are about to assign ${individualLeave.days} leave days to ${selectedEmployee.firstName} ${selectedEmployee.lastName} for ${getMonthName(individualLeave.month)} ${individualLeave.year}. Continue?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, assign leave'
      });

      if (result.isConfirmed) {
        await individualAllocate({
          employeeId: selectedEmployee.id,
          days: individualLeave.days,
          month: individualLeave.month,
          year: individualLeave.year,
          reason: individualLeave.reason,
        });

        await fetchEmployees();
        
        // Close the modal
        closeEmployeeLeaveModal();
        
        Swal.fire({
          title: 'Success!',
          text: `${individualLeave.days} leave days have been assigned to ${selectedEmployee.firstName} ${selectedEmployee.lastName}`,
          icon: 'success',
          confirmButtonColor: '#28a745'
        });
      }
    } catch (error) {
      console.error('Error assigning individual leave:', error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to assign leave days',
        icon: 'error',
        confirmButtonColor: '#d33'
      });
    }
  };

  const resetLeaveBalance = async (employeeId, currentBalance) => {
    try {
      const result = await Swal.fire({
        title: 'Reset Leave Balance',
        text: 'Are you sure you want to reset this employee\'s leave balance to 0?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, reset it'
      });

      if (result.isConfirmed) {
        await updateEmployee(employeeId, {
          leaveBalance: 0,
          lastLeaveUpdate: new Date().toISOString(),
        });
        
        // Refresh employee data
        await fetchEmployees();
        
        Swal.fire({
          title: 'Reset Complete',
          text: 'The employee\'s leave balance has been reset to 0',
          icon: 'success',
          confirmButtonColor: '#28a745'
        });
      }
    } catch (error) {
      console.error('Error resetting leave balance:', error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to reset leave balance',
        icon: 'error',
        confirmButtonColor: '#d33'
      });
    }
  };

  // Helper function to get month name
  const getMonthName = (monthNumber) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June', 
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[monthNumber - 1];
  };

  // Filter employees based on search query
  const filteredEmployees = employees.filter(employee => {
    const searchTermLower = searchQuery.toLowerCase();
    return (
      employee.firstName?.toLowerCase().includes(searchTermLower) ||
      employee.lastName?.toLowerCase().includes(searchTermLower) ||
      employee.employeeId?.toLowerCase().includes(searchTermLower) ||
      employee.department?.toLowerCase().includes(searchTermLower) ||
      employee.position?.toLowerCase().includes(searchTermLower) ||
      employee.email?.toLowerCase().includes(searchTermLower) ||
      `${employee.firstName} ${employee.lastName}`.toLowerCase().includes(searchTermLower)
    );
  });

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="text-success">Manage Leave Days</h1>
        <button 
          className="btn btn-outline-secondary" 
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </div>

      {/* Bulk Leave Assignment Section */}
      <div className="card shadow-sm mb-4">
        <div className="card-header bg-success text-white">
          <h5 className="mb-0">Bulk Leave Assignment</h5>
        </div>
        <div className="card-body">
          <div className="row align-items-end">
            <div className="col-md-3 mb-3 mb-md-0">
              <label htmlFor="days" className="form-label">Number of Days</label>
              <input
                type="number"
                className="form-control"
                id="days"
                name="days"
                value={bulkLeaves.days}
                onChange={handleBulkInputChange}
                min="0.01"
                step="0.01"
                required
              />
            </div>
            <div className="col-md-3 mb-3 mb-md-0">
              <label htmlFor="month" className="form-label">Month</label>
              <select
                className="form-select"
                id="month"
                name="month"
                value={bulkLeaves.month}
                onChange={handleBulkInputChange}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3 mb-3 mb-md-0">
              <label htmlFor="year" className="form-label">Year</label>
              <select
                className="form-select"
                id="year"
                name="year"
                value={bulkLeaves.year}
                onChange={handleBulkInputChange}
              >
                {Array.from({ length: 5 }, (_, i) => {
                  const year = new Date().getFullYear() + i;
                  return <option key={year} value={year}>{year}</option>;
                })}
              </select>
            </div>
            <div className="col-md-3">
              <button 
                className="btn btn-success w-100" 
                onClick={assignBulkLeaves}
                disabled={loading}
              >
                {loading ? (
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                ) : null}
                Assign to All Employees
              </button>
            </div>
          </div>
          <div className="mt-3">
            <small className="text-muted">
              This will add the specified number of leave days to all employees' current leave balance.
            </small>
          </div>
        </div>
      </div>

      {/* Employee List Section */}
      <div className="card shadow-sm">
        <div className="card-header bg-success text-white">
          <h5 className="mb-0">Employee Leave Management</h5>
        </div>
        <div className="card-body">
          {/* Search bar */}
          <div className="mb-4">
            <div className="input-group">
              <span className="input-group-text bg-success text-white">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, ID, department, position..."
                value={searchQuery}
                onChange={handleSearchChange}
              />
              {searchQuery && (
                <button 
                  className="btn btn-outline-secondary" 
                  type="button"
                  onClick={() => setSearchQuery('')}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="text-center py-4">
              <div className="spinner-border text-success" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="alert alert-info">
              {searchQuery ? "No employees found matching your search criteria" : "No employees found"}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-hover">
                <thead className="table-success">
                  <tr>
                    <th>Name</th>
                    <th>ID</th>
                    <th>Department</th>
                    <th>Position</th>
                    <th>Leave Balance</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map(employee => (
                    <tr key={employee.id}>
                      <td>{employee.firstName} {employee.lastName}</td>
                      <td>{employee.employeeId}</td>
                      <td>{employee.department}</td>
                      <td>{employee.position}</td>
                      <td>
                        <span className="badge bg-info text-dark fs-6">
                          {employee.leaveBalance || 0} days
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <button 
                            className="btn btn-success btn-sm" 
                            onClick={() => openEmployeeLeaveModal(employee)}
                          >
                            Add Leave
                          </button>
                          <button 
                            className="btn btn-warning btn-sm" 
                            onClick={() => resetLeaveBalance(employee.id, employee.leaveBalance)}
                            disabled={!employee.leaveBalance || employee.leaveBalance === 0}
                          >
                            Reset
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Individual Leave Assignment Modal */}
      {selectedEmployee && (
        <div className="modal fade show" tabIndex="-1" role="dialog" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog" role="document">
            <div className="modal-content">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title">Assign Leave Days to {selectedEmployee.firstName} {selectedEmployee.lastName}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={closeEmployeeLeaveModal} aria-label="Close"></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label htmlFor="individualDays" className="form-label">Number of Days</label>
                  <input
                    type="number"
                    className="form-control"
                    id="individualDays"
                    name="days"
                    value={individualLeave.days}
                    onChange={handleIndividualInputChange}
                    min="0.01"
                    step="0.01"
                    required
                  />
                </div>
                <div className="row mb-3">
                  <div className="col-md-6">
                    <label htmlFor="individualMonth" className="form-label">Month</label>
                    <select
                      className="form-select"
                      id="individualMonth"
                      name="month"
                      value={individualLeave.month}
                      onChange={handleIndividualInputChange}
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="individualYear" className="form-label">Year</label>
                    <select
                      className="form-select"
                      id="individualYear"
                      name="year"
                      value={individualLeave.year}
                      onChange={handleIndividualInputChange}
                    >
                      {Array.from({ length: 5 }, (_, i) => {
                        const year = new Date().getFullYear() + i;
                        return <option key={year} value={year}>{year}</option>;
                      })}
                    </select>
                  </div>
                </div>
                <div className="mb-3">
                  <label htmlFor="reason" className="form-label">Reason (Optional)</label>
                  <textarea
                    className="form-control"
                    id="reason"
                    name="reason"
                    rows="3"
                    value={individualLeave.reason}
                    onChange={handleIndividualInputChange}
                  ></textarea>
                </div>
                <div className="alert alert-info">
                  <small>
                    Current leave balance: <strong>{selectedEmployee.leaveBalance || 0} days</strong><br />
                    After this assignment: <strong>{(selectedEmployee.leaveBalance || 0) + individualLeave.days} days</strong>
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeEmployeeLeaveModal}>Cancel</button>
                <button type="button" className="btn btn-success" onClick={assignIndividualLeave}>Assign Leave Days</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageLeaves;
