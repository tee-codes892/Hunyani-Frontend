import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listEmployees, listPayrollEmployees, listTeamEmployees, getEmployee, getEmployeeByEmail, deleteEmployee, updateEmployee } from './api/employees';
import 'bootstrap-icons/font/bootstrap-icons.css';
import Swal from 'sweetalert2';
import { useAuth } from './AuthContext';
import RoleSidebar from './RoleSidebar';

const ManageEmployees = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const canManageEmployees = (currentUser?.role || '').toLowerCase() === 'hr';

  const createEmptyQualification = () => ({
    education: '',
    institution: '',
    graduationYear: ''
  });

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        if (!currentUser) {
          navigate('/login', { replace: true });
          return;
        }

        let role = (currentUser.role || '').toLowerCase();
        if (!role) {
          try {
            const profile = await getEmployee(currentUser.uid);
            role = (profile.role || '').toLowerCase();
          } catch {
            if (currentUser.email) {
              const profileByEmail = await getEmployeeByEmail(currentUser.email);
              role = (profileByEmail.role || '').toLowerCase();
            }
          }
        }

        let employeesList = [];
        if (role === 'hr') {
          employeesList = await listEmployees();
        } else if (role === 'hod') {
          employeesList = await listTeamEmployees();
        } else if (role === 'wages') {
          employeesList = await listPayrollEmployees();
        }

        const normalized = (employeesList || []).map((emp) => ({
          ...emp,
          firstName: emp.firstName || emp.name || emp.first_name || '',
          lastName: emp.lastName || emp.surname || emp.last_name || '',
          employeeId: emp.employeeId || emp.employee_id || '',
        }));
        setEmployees(normalized);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch employees');
        setLoading(false);
        console.error(err);
      }
    };

    fetchEmployees();
  }, [currentUser, navigate]);

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Delete Employee',
      text: 'Please select the reason for employee deletion',
      icon: 'warning',
      input: 'select',
      inputOptions: {
        resignation: 'Resignation',
        retirement: 'Retirement',
        death: 'Death',
        termination: 'Termination',
        other: 'Other'
      },
      inputPlaceholder: 'Select a reason',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete',
      inputValidator: (value) => {
        if (!value) {
          return 'Please select a reason for deletion';
        }
      }
    });

    if (result.isConfirmed) {
      try {
        await deleteEmployee(id);
        setEmployees(employees.filter(employee => employee.id !== id));
        
        Swal.fire({
          title: 'Deleted!',
          text: `Employee has been deleted due to ${result.value}.`,
          icon: 'success',
          confirmButtonColor: '#28a745'
        });
      } catch (err) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to delete employee',
          icon: 'error',
          confirmButtonColor: '#d33'
        });
        console.error(err);
      }
    }
  };

  const handleEdit = (employee) => {
    // Ensure educationQualifications is an array
    let updatedEmployee = { ...employee };
    
    // If educationQualifications doesn't exist or isn't an array, create it from existing data
    if (!Array.isArray(updatedEmployee.educationQualifications)) {
      updatedEmployee.educationQualifications = [];
      
      // If there's existing education data, add it as first qualification
      if (updatedEmployee.highestEducation || updatedEmployee.institution || updatedEmployee.graduationYear) {
        updatedEmployee.educationQualifications.push({
          education: updatedEmployee.highestEducation || '',
          institution: updatedEmployee.institution || '',
          graduationYear: updatedEmployee.graduationYear || ''
        });
      } else {
        // Add an empty qualification if there's no existing data
        updatedEmployee.educationQualifications.push(createEmptyQualification());
      }
    }
    
    setEditData(updatedEmployee);
    setSelectedEmployee(employee);
    setEditMode(true);
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setEditData({});
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditData({
      ...editData,
      [name]: value
    });
  };

  // Handle education fields
  const handleEducationChange = (index, e) => {
    const { name, value } = e.target;
    const updatedQualifications = [...editData.educationQualifications];
    updatedQualifications[index] = {
      ...updatedQualifications[index],
      [name]: value
    };
    
    setEditData({
      ...editData,
      educationQualifications: updatedQualifications
    });
  };

  // Add new education field
  const addEducationField = () => {
    setEditData({
      ...editData,
      educationQualifications: [
        ...editData.educationQualifications,
        createEmptyQualification()
      ]
    });
  };

  // Remove education field
  const removeEducationField = (index) => {
    if (editData.educationQualifications.length === 1) return;
    
    const updatedQualifications = [...editData.educationQualifications];
    updatedQualifications.splice(index, 1);
    
    setEditData({
      ...editData,
      educationQualifications: updatedQualifications
    });
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleSaveEdit = async () => {
    try {
      const { id, ...rest } = editData;
      await updateEmployee(id, rest);
      
      // Update local state
      setEmployees(employees.map(emp => 
        emp.id === editData.id ? editData : emp
      ));
      
      setEditMode(false);
      setEditData({});
      setSelectedEmployee(null);
    } catch (err) {
      setError('Failed to update employee');
      console.error(err);
    }
  };

  const openEmployeeDetails = (employee) => {
    if (!employee?.id) {
      Swal.fire({
        title: 'Error!',
        text: 'Employee record is missing an id.',
        icon: 'error',
        confirmButtonColor: '#d33'
      });
      return;
    }
    navigate(`/employees/${employee.id}`);
  };

  const closeEmployeeDetails = () => {
    setSelectedEmployee(null);
    setEditMode(false);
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

  if (loading) return <div className="container mt-5 text-center"><div className="spinner-border text-success" role="status"></div></div>;
  
  if (error) return <div className="container mt-5 alert alert-danger">{error}</div>;

  const backPath = (currentUser?.role || '').toLowerCase() === 'hr' ? '/dashboard' : '/employee-dashboard';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
      <RoleSidebar activeKey="employee-records" />
      <div className="container py-4" style={{ flex: 1 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="text-success">Manage Employees</h1>
        <Link to={backPath} className="btn btn-outline-secondary">Back to Dashboard</Link>
      </div>
      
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
      
      {filteredEmployees.length === 0 ? (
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map(employee => (
                <tr key={employee.id} style={{ cursor: 'pointer' }}>
                  <td onClick={() => openEmployeeDetails(employee)}>{employee.firstName} {employee.lastName}</td>
                  <td onClick={() => openEmployeeDetails(employee)}>{employee.employeeId}</td>
                  <td onClick={() => openEmployeeDetails(employee)}>{employee.department}</td>
                  <td onClick={() => openEmployeeDetails(employee)}>{employee.position}</td>
                  <td>
                    <div className="d-flex gap-2">
                      <button className="btn btn-info btn-sm" onClick={() => openEmployeeDetails(employee)}>View</button>
                      {canManageEmployees && (
                        <>
                          <button className="btn btn-warning btn-sm" onClick={() => handleEdit(employee)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(employee.id)}>Delete</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Employee Details/Edit Modal */}
      {selectedEmployee && (
        <div className="modal fade show" tabIndex="-1" role="dialog" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg" role="document">
            <div className="modal-content">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title">{editMode ? 'Edit Employee' : 'Employee Details'}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={closeEmployeeDetails} aria-label="Close"></button>
              </div>
              <div className="modal-body">
                <div className="container-fluid">
                  {editMode ? (
                    <form>
                      {/* Personal Information Section */}
                      <div className="mb-4">
                        <h6 className="text-success border-bottom pb-2">Personal Information</h6>
                        <div className="row mb-3">
                          <div className="col-md-6">
                            <label htmlFor="firstName" className="form-label">First Name*</label>
                            <input
                              type="text"
                              className="form-control"
                              id="firstName"
                              name="firstName"
                              value={editData.firstName || ''}
                              onChange={handleInputChange}
                              required
                            />
                          </div>
                          <div className="col-md-6">
                            <label htmlFor="lastName" className="form-label">Last Name*</label>
                            <input
                              type="text"
                              className="form-control"
                              id="lastName"
                              name="lastName"
                              value={editData.lastName || ''}
                              onChange={handleInputChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-6">
                            <label htmlFor="email" className="form-label">Email*</label>
                            <input
                              type="email"
                              className="form-control"
                              id="email"
                              name="email"
                              value={editData.email || ''}
                              onChange={handleInputChange}
                              required
                            />
                          </div>
                          <div className="col-md-6">
                            <label htmlFor="phone" className="form-label">Phone Number*</label>
                            <input
                              type="tel"
                              className="form-control"
                              id="phone"
                              name="phone"
                              value={editData.phone || ''}
                              onChange={handleInputChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-4">
                            <label htmlFor="dateOfBirth" className="form-label">Date of Birth</label>
                            <input
                              type="date"
                              className="form-control"
                              id="dateOfBirth"
                              name="dateOfBirth"
                              value={editData.dateOfBirth || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-4">
                            <label htmlFor="gender" className="form-label">Gender</label>
                            <select
                              className="form-select"
                              id="gender"
                              name="gender"
                              value={editData.gender || ''}
                              onChange={handleInputChange}
                            >
                              <option value="">Select Gender</option>
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                              <option value="Prefer not to say">Prefer not to say</option>
                            </select>
                          </div>
                          <div className="col-md-4">
                            <label htmlFor="maritalStatus" className="form-label">Marital Status</label>
                            <select
                              className="form-select"
                              id="maritalStatus"
                              name="maritalStatus"
                              value={editData.maritalStatus || ''}
                              onChange={handleInputChange}
                            >
                              <option value="">Select Status</option>
                              <option value="Single">Single</option>
                              <option value="Married">Married</option>
                              <option value="Divorced">Divorced</option>
                              <option value="Widowed">Widowed</option>
                            </select>
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-6">
                            <label htmlFor="nationality" className="form-label">Nationality</label>
                            <input
                              type="text"
                              className="form-control"
                              id="nationality"
                              name="nationality"
                              value={editData.nationality || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-6">
                            <label htmlFor="idNumber" className="form-label">ID/Passport Number</label>
                            <input
                              type="text"
                              className="form-control"
                              id="idNumber"
                              name="idNumber"
                              value={editData.idNumber || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Employment Details Section */}
                      <div className="mb-4">
                        <h6 className="text-success border-bottom pb-2">Employment Details</h6>
                        <div className="row mb-3">
                          <div className="col-md-6">
                            <label htmlFor="employeeId" className="form-label">Employee ID*</label>
                            <input
                              type="text"
                              className="form-control"
                              id="employeeId"
                              name="employeeId"
                              value={editData.employeeId || ''}
                              onChange={handleInputChange}
                              required
                            />
                          </div>
                          <div className="col-md-6">
                            <label htmlFor="department" className="form-label">Department*</label>
                            <select
                              className="form-select"
                              id="department"
                              name="department"
                              value={editData.department || ''}
                              onChange={handleInputChange}
                              required
                            >
                              <option value="">Select Department</option>
                              <option value="HR">Human Resources</option>
                              <option value="IT">Information Technology</option>
                              <option value="Finance">Finance</option>
                              <option value="Operations">Operations</option>
                              <option value="Marketing">Marketing</option>
                              <option value="Sales">Sales</option>
                              <option value="Administration">Administration</option>
                              <option value="Product">Product</option>
                              <option value="Research">Research & Development</option>
                              <option value="Customer Support">Customer Support</option>
                            </select>
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-6">
                            <label htmlFor="position" className="form-label">Position*</label>
                            <input
                              type="text"
                              className="form-control"
                              id="position"
                              name="position"
                              value={editData.position || ''}
                              onChange={handleInputChange}
                              required
                            />
                          </div>
                          <div className="col-md-6">
                            <label htmlFor="startDate" className="form-label">Start Date</label>
                            <input
                              type="date"
                              className="form-control"
                              id="startDate"
                              name="startDate"
                              value={editData.startDate || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-6">
                            <label htmlFor="employmentType" className="form-label">Employment Type</label>
                            <select
                              className="form-select"
                              id="employmentType"
                              name="employmentType"
                              value={editData.employmentType || ''}
                              onChange={handleInputChange}
                            >
                              <option value="">Select Type</option>
                              <option value="Full-time">Full-time</option>
                              <option value="Part-time">Part-time</option>
                              <option value="Contract">Contract</option>
                              <option value="Temporary">Temporary</option>
                              <option value="Intern">Intern</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label htmlFor="reportingManager" className="form-label">Reporting Manager</label>
                            <input
                              type="text"
                              className="form-control"
                              id="reportingManager"
                              name="reportingManager"
                              value={editData.reportingManager || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-6">
                            <label htmlFor="workLocation" className="form-label">Work Location</label>
                            <input
                              type="text"
                              className="form-control"
                              id="workLocation"
                              name="workLocation"
                              value={editData.workLocation || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-6">
                            <label htmlFor="salary" className="form-label">Salary</label>
                            <input
                              type="text"
                              className="form-control"
                              id="salary"
                              name="salary"
                              value={editData.salary || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Contact Information Section */}
                      <div className="mb-4">
                        <h6 className="text-success border-bottom pb-2">Contact Information</h6>
                        <div className="row mb-3">
                          <div className="col-md-12">
                            <label htmlFor="address" className="form-label">Address</label>
                            <textarea
                              className="form-control"
                              id="address"
                              name="address"
                              rows="2"
                              value={editData.address || ''}
                              onChange={handleInputChange}
                            ></textarea>
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-3">
                            <label htmlFor="city" className="form-label">City</label>
                            <input
                              type="text"
                              className="form-control"
                              id="city"
                              name="city"
                              value={editData.city || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-3">
                            <label htmlFor="state" className="form-label">State/Province</label>
                            <input
                              type="text"
                              className="form-control"
                              id="state"
                              name="state"
                              value={editData.state || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-3">
                            <label htmlFor="postalCode" className="form-label">Postal Code</label>
                            <input
                              type="text"
                              className="form-control"
                              id="postalCode"
                              name="postalCode"
                              value={editData.postalCode || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-3">
                            <label htmlFor="country" className="form-label">Country</label>
                            <input
                              type="text"
                              className="form-control"
                              id="country"
                              name="country"
                              value={editData.country || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Emergency Contact Section */}
                      <div className="mb-4">
                        <h6 className="text-success border-bottom pb-2">Emergency Contact</h6>
                        <div className="row mb-3">
                          <div className="col-md-4">
                            <label htmlFor="emergencyContact" className="form-label">Emergency Contact Name</label>
                            <input
                              type="text"
                              className="form-control"
                              id="emergencyContact"
                              name="emergencyContact"
                              value={editData.emergencyContact || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-4">
                            <label htmlFor="emergencyRelationship" className="form-label">Relationship</label>
                            <input
                              type="text"
                              className="form-control"
                              id="emergencyRelationship"
                              name="emergencyRelationship"
                              value={editData.emergencyRelationship || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-4">
                            <label htmlFor="emergencyPhone" className="form-label">Emergency Contact Phone</label>
                            <input
                              type="tel"
                              className="form-control"
                              id="emergencyPhone"
                              name="emergencyPhone"
                              value={editData.emergencyPhone || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Education Section */}
                      <div className="mb-4">
                        <h6 className="text-success border-bottom pb-2">Education & Qualifications</h6>
                        {editData.educationQualifications && editData.educationQualifications.map((qualification, index) => (
                          <div key={index} className="mb-4 p-3 border rounded">
                            <div className="d-flex justify-content-between mb-2">
                              <h6>Qualification #{index + 1}</h6>
                              {editData.educationQualifications.length > 1 && (
                                <button 
                                  type="button" 
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => removeEducationField(index)}
                                >
                                  <i className="bi bi-trash"></i> Remove
                                </button>
                              )}
                            </div>
                            <div className="row mb-3">
                              <div className="col-md-4">
                                <label htmlFor={`education-${index}`} className="form-label">Education Level</label>
                                <select
                                  className="form-select"
                                  id={`education-${index}`}
                                  name="education"
                                  value={qualification.education || ''}
                                  onChange={(e) => handleEducationChange(index, e)}
                                >
                                  <option value="">Select Education</option>
                                  <option value="High School">High School</option>
                                  <option value="Certificate">Certificate</option>
                                  <option value="Diploma">Diploma</option>
                                  <option value="Associate's Degree">Associate's Degree</option>
                                  <option value="Bachelor's Degree">Bachelor's Degree</option>
                                  <option value="Master's Degree">Master's Degree</option>
                                  <option value="Doctorate">Doctorate</option>
                                </select>
                              </div>
                              <div className="col-md-4">
                                <label htmlFor={`institution-${index}`} className="form-label">Institution</label>
                                <input
                                  type="text"
                                  className="form-control"
                                  id={`institution-${index}`}
                                  name="institution"
                                  value={qualification.institution || ''}
                                  onChange={(e) => handleEducationChange(index, e)}
                                />
                              </div>
                              <div className="col-md-4">
                                <label htmlFor={`graduationYear-${index}`} className="form-label">Graduation Year</label>
                                <input
                                  type="text"
                                  className="form-control"
                                  id={`graduationYear-${index}`}
                                  name="graduationYear"
                                  value={qualification.graduationYear || ''}
                                  onChange={(e) => handleEducationChange(index, e)}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                        
                        <div className="mb-3">
                          <button 
                            type="button" 
                            className="btn btn-outline-success"
                            onClick={addEducationField}
                          >
                            <i className="bi bi-plus-circle"></i> Add Another Qualification
                          </button>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-12">
                            <label htmlFor="skills" className="form-label">Skills</label>
                            <textarea
                              className="form-control"
                              id="skills"
                              name="skills"
                              rows="2"
                              value={editData.skills || ''}
                              onChange={handleInputChange}
                            ></textarea>
                            <small className="form-text text-muted">Separate skills with commas</small>
                          </div>
                        </div>
                      </div>

                      {/* Banking Information Section */}
                      <div className="mb-4">
                        <h6 className="text-success border-bottom pb-2">Banking Information</h6>
                        <div className="row mb-3">
                          <div className="col-md-4">
                            <label htmlFor="bankName" className="form-label">Bank Name</label>
                            <input
                              type="text"
                              className="form-control"
                              id="bankName"
                              name="bankName"
                              value={editData.bankName || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-4">
                            <label htmlFor="accountNumber" className="form-label">Account Number</label>
                            <input
                              type="text"
                              className="form-control"
                              id="accountNumber"
                              name="accountNumber"
                              value={editData.accountNumber || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                          <div className="col-md-4">
                            <label htmlFor="bankBranch" className="form-label">Bank Branch</label>
                            <input
                              type="text"
                              className="form-control"
                              id="bankBranch"
                              name="bankBranch"
                              value={editData.bankBranch || ''}
                              onChange={handleInputChange}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Additional Notes Section */}
                      <div className="mb-4">
                        <h6 className="text-success border-bottom pb-2">Additional Notes</h6>
                        <div className="row mb-3">
                          <div className="col-md-12">
                            <label htmlFor="notes" className="form-label">Notes</label>
                            <textarea
                              className="form-control"
                              id="notes"
                              name="notes"
                              rows="2"
                              value={editData.notes || ''}
                              onChange={handleInputChange}
                            ></textarea>
                          </div>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <>
                      {/* Personal Information */}
                      <div className="row mb-4">
                        <div className="col-12">
                          <h6 className="text-success border-bottom pb-2">Personal Information</h6>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Full Name:</strong> {selectedEmployee.firstName} {selectedEmployee.lastName}</p>
                          <p><strong>Email:</strong> {selectedEmployee.email}</p>
                          <p><strong>Phone:</strong> {selectedEmployee.phone}</p>
                          <p><strong>Date of Birth:</strong> {selectedEmployee.dateOfBirth}</p>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Gender:</strong> {selectedEmployee.gender}</p>
                          <p><strong>Marital Status:</strong> {selectedEmployee.maritalStatus}</p>
                          <p><strong>Nationality:</strong> {selectedEmployee.nationality}</p>
                          <p><strong>ID/Passport Number:</strong> {selectedEmployee.idNumber}</p>
                        </div>
                      </div>

                      {/* Employment Details */}
                      <div className="row mb-4">
                        <div className="col-12">
                          <h6 className="text-success border-bottom pb-2">Employment Details</h6>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Employee ID:</strong> {selectedEmployee.employeeId}</p>
                          <p><strong>Department:</strong> {selectedEmployee.department}</p>
                          <p><strong>Role:</strong> {(selectedEmployee.role || 'employee').toUpperCase()}</p>
                          {selectedEmployee.role === 'hod' && (
                            <p><strong>HOD Department:</strong> {selectedEmployee.department}</p>
                          )}
                          <p><strong>Position:</strong> {selectedEmployee.position}</p>
                          <p><strong>Start Date:</strong> {selectedEmployee.startDate}</p>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Employment Status:</strong> {selectedEmployee.employmentStatus}</p>
                          <p><strong>Employment Type:</strong> {selectedEmployee.employmentType}</p>
                          <p><strong>Grade:</strong> {selectedEmployee.grade}</p>
                          <p><strong>Reporting Manager:</strong> {selectedEmployee.reportingManager}</p>
                          <p><strong>Work Location:</strong> {selectedEmployee.workLocation}</p>
                          <p><strong>Gross Salary:</strong> {selectedEmployee.grossSalary}</p>
                        </div>
                      </div>

                      {/* Contact Information */}
                      <div className="row mb-4">
                        <div className="col-12">
                          <h6 className="text-success border-bottom pb-2">Contact Information</h6>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Address:</strong> {selectedEmployee.address}</p>
                          <p><strong>City:</strong> {selectedEmployee.city}</p>
                        </div>
                        <div className="col-md-6">
                          <p><strong>State/Province:</strong> {selectedEmployee.state}</p>
                          <p><strong>Postal Code:</strong> {selectedEmployee.postalCode}</p>
                          <p><strong>Country:</strong> {selectedEmployee.country}</p>
                        </div>
                      </div>

                      {/* Emergency Contact */}
                      <div className="row mb-4">
                        <div className="col-12">
                          <h6 className="text-success border-bottom pb-2">Emergency Contact</h6>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Name:</strong> {selectedEmployee.emergencyContact}</p>
                          <p><strong>Relationship:</strong> {selectedEmployee.emergencyRelationship}</p>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Phone:</strong> {selectedEmployee.emergencyPhone}</p>
                        </div>
                      </div>

                      {/* Education & Qualifications */}
                      <div className="row mb-4">
                        <div className="col-12">
                          <h6 className="text-success border-bottom pb-2">Education & Qualifications</h6>
                        </div>
                        {selectedEmployee.educationQualifications && selectedEmployee.educationQualifications.length > 0 ? (
                          selectedEmployee.educationQualifications.map((qualification, index) => (
                            <div key={index} className="col-12 mb-2">
                              <div className="p-2 border-bottom">
                                <p className="mb-1"><strong>Qualification #{index + 1}</strong></p>
                                <div className="row">
                                  <div className="col-md-4">
                                    <p><strong>Education:</strong> {qualification.education}</p>
                                  </div>
                                  <div className="col-md-4">
                                    <p><strong>Institution:</strong> {qualification.institution}</p>
                                  </div>
                                  <div className="col-md-4">
                                    <p><strong>Graduation Year:</strong> {qualification.graduationYear}</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="col-md-12">
                            <p><strong>Highest Education:</strong> {selectedEmployee.highestEducation}</p>
                            <p><strong>Institution:</strong> {selectedEmployee.institution}</p>
                            <p><strong>Graduation Year:</strong> {selectedEmployee.graduationYear}</p>
                          </div>
                        )}
                        {selectedEmployee.skills && (
                          <div className="col-md-12 mt-2">
                            <p><strong>Skills:</strong> {selectedEmployee.skills}</p>
                          </div>
                        )}
                      </div>

                      {/* Banking Information */}
                      <div className="row mb-4">
                        <div className="col-12">
                          <h6 className="text-success border-bottom pb-2">Banking Information</h6>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Bank Name:</strong> {selectedEmployee.bankName}</p>
                          <p><strong>Account Number:</strong> {selectedEmployee.accountNumber}</p>
                        </div>
                        <div className="col-md-6">
                          <p><strong>Bank Branch:</strong> {selectedEmployee.bankBranch}</p>
                        </div>
                      </div>

                      {/* Additional Information */}
                      {selectedEmployee.notes && (
                        <div className="row">
                          <div className="col-12">
                            <h6 className="text-success border-bottom pb-2">Additional Notes</h6>
                            <p>{selectedEmployee.notes}</p>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                {editMode ? (
                  <>
                    <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>Cancel</button>
                    <button type="button" className="btn btn-success" onClick={handleSaveEdit}>Save Changes</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-secondary" onClick={closeEmployeeDetails}>Close</button>
                    {canManageEmployees && (
                      <button type="button" className="btn btn-warning" onClick={() => handleEdit(selectedEmployee)}>Edit Employee</button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default ManageEmployees; 