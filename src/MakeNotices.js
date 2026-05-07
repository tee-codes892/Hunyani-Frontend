import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { listNoticesAdmin, createNotice, updateNotice, deleteNotice as removeNotice } from './api/notices';
import { listEmployees } from './api/employees';
import { motion } from 'framer-motion';
import { FiEdit, FiTrash2, FiCalendar, FiUser, FiRefreshCw, FiUsers, FiBriefcase, FiSend } from 'react-icons/fi';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Swal from 'sweetalert2';

/**
 * MakeNotices - Company Notices Management Component
 * 
 * This component provides a UI for managing company notices:
 * - View all notices with the most recent first
 * - Create new notices
 * - Edit existing notices
 * - Delete notices
 * - Target notices to all employees, specific departments, or individual employees
 * 
 * All notices are stored in Firestore in the "notices" collection
 * with the following data structure:
 * {
 *   title: string,
 *   content: string,
 *   date: Timestamp,
 *   author: string,
 *   authorId: string,
 *   createdAt: Timestamp,
 *   updatedAt: Timestamp (optional),
 *   audience: {
 *     type: 'all' | 'department' | 'employee',
 *     targets: [] | ['department1', 'department2'] | ['employeeId1', 'employeeId2']
 *   }
 * }
 */
const MakeNotices = () => {
  const { currentUser } = useAuth();
  const [notices, setNotices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [newNotice, setNewNotice] = useState({
    title: '',
    content: '',
    date: new Date().toISOString().split('T')[0],
    audience: {
      type: 'all',
      targets: []
    }
  });
  const [isEditing, setIsEditing] = useState(false);
  const [currentNoticeId, setCurrentNoticeId] = useState(null);
  const [selectedTargets, setSelectedTargets] = useState([]);

  // Fetch notices from Firestore
  const fetchNotices = useCallback(async (isRefreshing = false) => {
    try {
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      
      const raw = await listNoticesAdmin({ sort: 'created_at', direction: 'desc' });
      const noticesData = raw.map((n) => {
        let dateStr = n.date;
        if (n.date?.toDate) dateStr = n.date.toDate().toISOString().split('T')[0];
        else if (typeof n.date === 'string') dateStr = n.date.split('T')[0];
        return { ...n, date: dateStr };
      });
      
      setNotices(noticesData);
      
      if (isRefreshing) {
        toast.success("Notices refreshed successfully");
      }
    } catch (error) {
      console.error("Error fetching notices:", error);
      toast.error("Failed to load notices");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Fetch departments and employees for targeting
  const fetchTargetingOptions = useCallback(async () => {
    try {
      setLoadingTargets(true);
      
      // Fetch unique departments
      const employeesSnapshot = await listEmployees();
      const employeesData = [];
      const departmentsSet = new Set();

      employeesSnapshot.forEach((employee) => {
        
        employeesData.push(employee);
        
        // Add department to set if it exists
        if (employee.department) {
          departmentsSet.add(employee.department);
        }
      });
      
      setEmployees(employeesData);
      setDepartments(Array.from(departmentsSet).sort());
    } catch (error) {
      console.error("Error fetching targeting options:", error);
      toast.error("Failed to load departments and employees");
    } finally {
      setLoadingTargets(false);
    }
  }, []);

  // Initial load of notices and targeting options
  useEffect(() => {
    fetchNotices();
    fetchTargetingOptions();
  }, [fetchNotices, fetchTargetingOptions]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewNotice(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle audience type change
  const handleAudienceTypeChange = (e) => {
    const audienceType = e.target.value;
    setNewNotice(prev => ({
      ...prev,
      audience: {
        ...prev.audience,
        type: audienceType,
        targets: []
      }
    }));
    setSelectedTargets([]);
  };

  // Handle target selection
  const handleTargetSelection = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
    setSelectedTargets(selectedOptions);
    setNewNotice(prev => ({
      ...prev,
      audience: {
        ...prev.audience,
        targets: selectedOptions
      }
    }));
  };

  // Add or update a notice in Firestore
  const addNotice = async (e) => {
    e.preventDefault();
    
    if (!newNotice.title || !newNotice.content) {
      toast.warning('Please fill in all required fields');
      return;
    }

    // Validate audience settings
    if (
      (newNotice.audience.type === 'department' || newNotice.audience.type === 'employee') && 
      newNotice.audience.targets.length === 0
    ) {
      toast.warning(`Please select at least one ${newNotice.audience.type === 'department' ? 'department' : 'employee'}`);
      return;
    }

    try {
      if (isEditing) {
        await updateNotice(currentNoticeId, {
          title: newNotice.title,
          content: newNotice.content,
          date: newNotice.date,
          audience: newNotice.audience,
        });
        
        // Update local state
        setNotices(notices.map(n => n.id === currentNoticeId ? {
          ...n,
          title: newNotice.title,
          content: newNotice.content,
          date: newNotice.date,
          audience: newNotice.audience
        } : n));
        
        toast.success("Notice updated successfully");
        setIsEditing(false);
        setCurrentNoticeId(null);
      } else {
        const created = await createNotice({
          title: newNotice.title,
          content: newNotice.content,
          date: newNotice.date,
          author: currentUser?.displayName || currentUser?.email || 'Anonymous',
          authorId: currentUser?.uid || 'anonymous',
          audience: newNotice.audience,
        });

        const newNoticeObj = {
          ...created,
          id: created.id,
          date: newNotice.date,
        };

        setNotices([newNoticeObj, ...notices]);
        toast.success("Notice posted successfully");
      }

      // Reset form
      setNewNotice({
        title: '',
        content: '',
        date: new Date().toISOString().split('T')[0],
        audience: {
          type: 'all',
          targets: []
        }
      });
      setSelectedTargets([]);
    } catch (error) {
      console.error("Error saving notice:", error);
      toast.error(isEditing ? "Failed to update notice" : "Failed to post notice");
    }
  };

  // Handle refresh button click
  const handleRefresh = () => {
    fetchNotices(true);
  };

  // Prepare a notice for editing
  const editNotice = (id) => {
    const noticeToEdit = notices.find(notice => notice.id === id);
    
    // Set default audience if not present in existing notice
    const audience = noticeToEdit.audience || { type: 'all', targets: [] };
    
    setNewNotice({
      title: noticeToEdit.title,
      content: noticeToEdit.content,
      date: noticeToEdit.date,
      audience: audience
    });
    
    setSelectedTargets(audience.targets || []);
    setIsEditing(true);
    setCurrentNoticeId(id);
  };

  // Delete a notice from Firestore
  const deleteNotice = async (id) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete Notice?',
      text: 'Are you sure you want to delete this notice?',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    });
    if (result.isConfirmed) {
      try {
        await removeNotice(id);
        setNotices(notices.filter(notice => notice.id !== id));
        toast.success("Notice deleted successfully");
      } catch (error) {
        console.error("Error deleting notice:", error);
        toast.error("Failed to delete notice");
      }
    }
  };

  // Helper function to get audience badge/label
  const getAudienceBadge = (audience) => {
    if (!audience) return null;
    
    switch (audience.type) {
      case 'all':
        return (
          <span className="badge bg-info rounded-pill px-2 py-1 d-inline-flex align-items-center">
            <FiUsers className="me-1" size={12} /> All Employees
          </span>
        );
      case 'department':
        return (
          <span className="badge bg-warning text-dark rounded-pill px-2 py-1 d-inline-flex align-items-center">
            <FiBriefcase className="me-1" size={12} /> {audience.targets.length} {audience.targets.length === 1 ? 'Department' : 'Departments'}
          </span>
        );
      case 'employee':
        return (
          <span className="badge bg-secondary rounded-pill px-2 py-1 d-inline-flex align-items-center">
            <FiUser className="me-1" size={12} /> {audience.targets.length} {audience.targets.length === 1 ? 'Employee' : 'Employees'}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="container py-5">
      <ToastContainer position="top-right" autoClose={3000} />
      
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="d-flex justify-content-between align-items-center mb-4"
      >
        <h1 className="display-5 fw-bold text-success">Company Notices</h1>
        <Link to="/dashboard" className="btn btn-outline-secondary rounded-pill">
          <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
        </Link>
      </motion.div>

      <div className="row g-4">
        <div className="col-lg-4">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="card shadow border-0 rounded-4"
          >
            <div className="card-body p-4">
              <h3 className="card-title text-success mb-4">
                {isEditing ? 'Edit Notice' : 'Create New Notice'}
              </h3>
              <form onSubmit={addNotice}>
                <div className="mb-3">
                  <label htmlFor="title" className="form-label fw-medium">Title</label>
                  <input 
                    type="text" 
                    className="form-control form-control-lg rounded-3 border-1" 
                    id="title" 
                    name="title"
                    value={newNotice.title}
                    onChange={handleInputChange}
                    placeholder="Enter notice title"
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="content" className="form-label fw-medium">Content</label>
                  <textarea 
                    className="form-control rounded-3 border-1" 
                    id="content" 
                    name="content"
                    rows="5"
                    value={newNotice.content}
                    onChange={handleInputChange}
                    placeholder="Enter notice details"
                    required
                  ></textarea>
                </div>
                <div className="mb-3">
                  <label htmlFor="date" className="form-label fw-medium">Date</label>
                  <input 
                    type="date" 
                    className="form-control rounded-3 border-1" 
                    id="date" 
                    name="date"
                    value={newNotice.date}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                
                {/* Notice audience selection */}
                <div className="mb-3">
                  <label className="form-label fw-medium">
                    <FiSend className="me-2" />Send To
                  </label>
                  <select 
                    className="form-select rounded-3 border-1 mb-2" 
                    value={newNotice.audience.type}
                    onChange={handleAudienceTypeChange}
                  >
                    <option value="all">All Employees</option>
                    <option value="department">Specific Department(s)</option>
                    <option value="employee">Specific Employee(s)</option>
                  </select>
                  
                  {newNotice.audience.type === 'department' && (
                    <div className="mt-2">
                      <label className="form-label small">Select Department(s)</label>
                      {loadingTargets ? (
                        <div className="d-flex align-items-center">
                          <div className="spinner-border spinner-border-sm text-success me-2" role="status">
                            <span className="visually-hidden">Loading...</span>
                          </div>
                          <span className="small text-muted">Loading departments...</span>
                        </div>
                      ) : departments.length === 0 ? (
                        <div className="alert alert-warning py-2 small">
                          No departments found
                        </div>
                      ) : (
                        <select 
                          className="form-select rounded-3 border-1" 
                          multiple 
                          size={Math.min(5, departments.length)}
                          value={selectedTargets}
                          onChange={handleTargetSelection}
                        >
                          {departments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                      )}
                      <small className="text-muted d-block mt-1">
                        Hold Ctrl (or Cmd) to select multiple departments
                      </small>
                    </div>
                  )}
                  
                  {newNotice.audience.type === 'employee' && (
                    <div className="mt-2">
                      <label className="form-label small">Select Employee(s)</label>
                      {loadingTargets ? (
                        <div className="d-flex align-items-center">
                          <div className="spinner-border spinner-border-sm text-success me-2" role="status">
                            <span className="visually-hidden">Loading...</span>
                          </div>
                          <span className="small text-muted">Loading employees...</span>
                        </div>
                      ) : employees.length === 0 ? (
                        <div className="alert alert-warning py-2 small">
                          No employees found
                        </div>
                      ) : (
                        <select 
                          className="form-select rounded-3 border-1" 
                          multiple 
                          size={Math.min(5, employees.length)}
                          value={selectedTargets}
                          onChange={handleTargetSelection}
                        >
                          {employees.map(emp => (
                            <option key={emp.id} value={emp.id}>
                              {emp.firstName} {emp.lastName} ({emp.department || 'No Department'})
                            </option>
                          ))}
                        </select>
                      )}
                      <small className="text-muted d-block mt-1">
                        Hold Ctrl (or Cmd) to select multiple employees
                      </small>
                    </div>
                  )}
                </div>
                
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit" 
                  className="btn btn-success btn-lg w-100 rounded-3 shadow-sm mt-2"
                >
                  {isEditing ? 'Update Notice' : 'Post Notice'}
                </motion.button>
                {isEditing && (
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="button" 
                    className="btn btn-outline-secondary btn-lg w-100 mt-2 rounded-3"
                    onClick={() => {
                      setIsEditing(false);
                      setCurrentNoticeId(null);
                      setNewNotice({
                        title: '',
                        content: '',
                        date: new Date().toISOString().split('T')[0],
                        audience: {
                          type: 'all',
                          targets: []
                        }
                      });
                      setSelectedTargets([]);
                    }}
                  >
                    Cancel Edit
                  </motion.button>
                )}
              </form>
            </div>
          </motion.div>
        </div>

        <div className="col-lg-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 className="text-success fw-bold mb-0">Current Notices</h3>
              <button 
                className="btn btn-outline-success rounded-circle p-2"
                onClick={handleRefresh}
                disabled={loading || refreshing}
              >
                <FiRefreshCw className={`${refreshing ? 'spin' : ''}`} size={20} />
              </button>
            </div>
            
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2 text-muted">Loading notices...</p>
              </div>
            ) : notices.length === 0 ? (
              <div className="alert alert-info rounded-3 shadow-sm p-4">
                <div className="text-center">
                  <i className="bi bi-info-circle fs-1"></i>
                  <p className="mt-2 mb-0">No notices available</p>
                </div>
              </div>
            ) : (
              notices.map(notice => (
                <motion.div 
                  key={notice.id} 
                  className="card mb-3 border-0 shadow-sm rounded-4 overflow-hidden"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  whileHover={{ y: -5, boxShadow: '0 10px 20px rgba(0,0,0,0.1)' }}
                >
                  <div className="card-body p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div>
                        <h4 className="card-title text-primary fw-bold mb-1">{notice.title}</h4>
                        {notice.audience && getAudienceBadge(notice.audience)}
                      </div>
                      <span className="badge bg-success rounded-pill px-3 py-2 shadow-sm">
                        <FiCalendar className="me-1" />{notice.date}
                      </span>
                    </div>
                    <p className="card-text lead fs-6">{notice.content}</p>
                    <div className="d-flex justify-content-between align-items-center mt-3">
                      <small className="text-muted d-flex align-items-center">
                        <FiUser className="me-1" /> {notice.author}
                      </small>
                      <div>
                        <button 
                          className="btn btn-sm btn-outline-primary me-2 rounded-pill"
                          onClick={() => editNotice(notice.id)}
                        >
                          <FiEdit className="me-1" /> Edit
                        </button>
                        <button 
                          className="btn btn-sm btn-outline-danger rounded-pill"
                          onClick={() => deleteNotice(notice.id)}
                        >
                          <FiTrash2 className="me-1" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </motion.div>
        </div>
      </div>

      <style jsx>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default MakeNotices; 