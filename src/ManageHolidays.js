import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listHolidays, createHoliday, updateHoliday, deleteHoliday as deleteHolidayApi } from './api/holidays';
import Swal from 'sweetalert2';

const ManageHolidays = () => {
  const navigate = useNavigate();
  const [holidays, setHolidays] = useState([]);
  const [newHoliday, setNewHoliday] = useState({
    name: '',
    date: '',
    description: ''
  });
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHolidays();
  }, []);

  const fetchHolidays = async () => {
    try {
      setLoading(true);
      let holidayList = await listHolidays();
      if (!Array.isArray(holidayList)) holidayList = [];
      
      // Sort holidays by date
      holidayList.sort((a, b) => new Date(a.date) - new Date(b.date));
      
      setHolidays(holidayList);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching holidays:', error);
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewHoliday(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditingHoliday(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addHoliday = async (e) => {
    e.preventDefault();
    
    if (!newHoliday.name || !newHoliday.date) {
      await Swal.fire({
        icon: 'warning',
        title: 'Missing Fields',
        text: 'Please provide both a name and date for the holiday',
      });
      return;
    }
    
    try {
      await createHoliday({
        name: newHoliday.name,
        date: newHoliday.date,
        description: newHoliday.description || '',
      });
      
      setNewHoliday({
        name: '',
        date: '',
        description: ''
      });
      
      fetchHolidays();
    } catch (error) {
      console.error('Error adding holiday:', error);
    }
  };

  const startEditing = (holiday) => {
    setEditingHoliday(holiday);
  };

  const cancelEditing = () => {
    setEditingHoliday(null);
  };

  const saveEdit = async () => {
    if (!editingHoliday.name || !editingHoliday.date) {
      await Swal.fire({
        icon: 'warning',
        title: 'Missing Fields',
        text: 'Please provide both a name and date for the holiday',
      });
      return;
    }
    
    try {
      await updateHoliday(editingHoliday.id, {
        name: editingHoliday.name,
        date: editingHoliday.date,
        description: editingHoliday.description || '',
      });
      
      setEditingHoliday(null);
      fetchHolidays();
    } catch (error) {
      console.error('Error updating holiday:', error);
    }
  };

  const deleteHoliday = async (id) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete Holiday?',
      text: 'Are you sure you want to delete this holiday?',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    });
    if (result.isConfirmed) {
      try {
        await deleteHolidayApi(id);
        fetchHolidays();
      } catch (error) {
        console.error('Error deleting holiday:', error);
      }
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="text-success">Manage Company Holidays</h1>
        <button 
          className="btn btn-outline-secondary" 
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </div>

      <div className="row">
        <div className="col-md-4">
          <div className="card shadow-sm">
            <div className="card-body">
              <h3 className="card-title text-success mb-3">Add New Holiday</h3>
              <form onSubmit={addHoliday}>
                <div className="mb-3">
                  <label htmlFor="name" className="form-label">Holiday Name</label>
                  <input
                    type="text"
                    className="form-control"
                    id="name"
                    name="name"
                    value={newHoliday.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="date" className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control"
                    id="date"
                    name="date"
                    value={newHoliday.date}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="description" className="form-label">Description (Optional)</label>
                  <textarea
                    className="form-control"
                    id="description"
                    name="description"
                    value={newHoliday.description}
                    onChange={handleInputChange}
                    rows="3"
                  ></textarea>
                </div>
                <button type="submit" className="btn btn-success w-100">Add Holiday</button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-md-8">
          <div className="card shadow-sm">
            <div className="card-body">
              <h3 className="card-title text-success mb-3">Company Holidays</h3>
              
              {loading ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-success" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : holidays.length === 0 ? (
                <div className="alert alert-info">No holidays have been added yet.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-success">
                      <tr>
                        <th>Holiday Name</th>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holidays.map(holiday => (
                        <tr key={holiday.id}>
                          {editingHoliday && editingHoliday.id === holiday.id ? (
                            <>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  name="name"
                                  value={editingHoliday.name}
                                  onChange={handleEditInputChange}
                                  required
                                />
                              </td>
                              <td>
                                <input
                                  type="date"
                                  className="form-control form-control-sm"
                                  name="date"
                                  value={editingHoliday.date}
                                  onChange={handleEditInputChange}
                                  required
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  name="description"
                                  value={editingHoliday.description || ''}
                                  onChange={handleEditInputChange}
                                />
                              </td>
                              <td>
                                <div className="btn-group btn-group-sm">
                                  <button 
                                    className="btn btn-success" 
                                    onClick={saveEdit}
                                  >
                                    Save
                                  </button>
                                  <button 
                                    className="btn btn-outline-secondary" 
                                    onClick={cancelEditing}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              <td>{holiday.name}</td>
                              <td>{new Date(holiday.date).toLocaleDateString()}</td>
                              <td>{holiday.description}</td>
                              <td>
                                <div className="btn-group btn-group-sm">
                                  <button 
                                    className="btn btn-outline-primary" 
                                    onClick={() => startEditing(holiday)}
                                  >
                                    Edit
                                  </button>
                                  <button 
                                    className="btn btn-outline-danger" 
                                    onClick={() => deleteHoliday(holiday.id)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageHolidays;
