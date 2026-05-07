import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { listEvents, createEvent, deleteEvent, updateEvent } from './api/events';

const EventsPlanning = () => {
  const { currentUser } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingEvent, setAddingEvent] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [newEvent, setNewEvent] = useState({
    title: '',
    date: '',
    location: '',
    description: '',
    organizer: ''
  });
  const [editing, setEditing] = useState(null);
  const [editData, setEditData] = useState({
    title: '',
    date: '',
    location: '',
    description: '',
    organizer: ''
  });
  const [notification, setNotification] = useState({ show: false, type: '', message: '' });

  // Fetch events from Firestore
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const eventsList = await listEvents({ filter: 'all' });
        eventsList.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
        setEvents(eventsList);
      } catch (error) {
        console.error("Error fetching events: ", error);
        showNotification('error', 'Failed to load events. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  // Auto-hide notification after 3 seconds
  useEffect(() => {
    if (notification.show) {
      const timer = setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const showNotification = (type, message) => {
    setNotification({ show: true, type, message });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewEvent(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    setAddingEvent(true);
    
    try {
      const eventToAdd = {
        ...newEvent,
        createdBy: currentUser ? currentUser.uid : 'anonymous',
        createdAt: new Date().toISOString(),
      };

      const created = await createEvent(eventToAdd);
      setEvents((prev) => [...prev, { ...created, id: created.id }]);
      
      // Reset the form
      setNewEvent({
        title: '',
        date: '',
        location: '',
        description: '',
        organizer: ''
      });
      
      showNotification('success', 'Event added successfully!');
    } catch (error) {
      console.error("Error adding event: ", error);
      showNotification('error', 'Failed to add event. Please try again.');
    } finally {
      setAddingEvent(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    setDeletingId(id);
    
    try {
      // Delete from Firestore
      await deleteEvent(id);
      
      // Update UI
      setEvents(prev => prev.filter(event => event.id !== id));
      showNotification('success', 'Event deleted successfully!');
    } catch (error) {
      console.error("Error deleting event: ", error);
      showNotification('error', 'Failed to delete event. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const startEditing = (event) => {
    setEditing(event.id);
    setEditData(event);
  };

  const handleUpdateEvent = async (e) => {
    e.preventDefault();
    setUpdatingId(editing);
    
    try {
      // Update in Firestore
      const { id, ...rest } = editData;
      await updateEvent(editing, {
        ...rest,
        updatedAt: new Date().toISOString(),
      });

      setEvents((prev) => prev.map((event) => (event.id === editing ? { ...editData } : event)));
      setEditing(null);
      showNotification('success', 'Event updated successfully!');
    } catch (error) {
      console.error("Error updating event: ", error);
      showNotification('error', 'Failed to update event. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="container-fluid">
      {/* Notification */}
      {notification.show && (
        <div className={`alert alert-${notification.type === 'success' ? 'success' : 'danger'} alert-dismissible fade show position-fixed top-0 end-0 m-3`} style={{ zIndex: 1050 }}>
          {notification.message}
          <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
        </div>
      )}
      
      <header className="bg-success text-white py-3 mb-4">
        <div className="container">
          <div className="d-flex justify-content-between align-items-center">
            <h1>Events Planning</h1>
            <Link to="/dashboard" className="btn btn-light">Back to Dashboard</Link>
          </div>
        </div>
      </header>

      <div className="container mb-5">
        <div className="row">
          <div className="col-lg-4 mb-4">
            <div className="card shadow">
              <div className="card-header bg-success text-white">
                <h3 className="mb-0">Add New Event</h3>
              </div>
              <div className="card-body">
                <form onSubmit={handleAddEvent}>
                  <div className="mb-3">
                    <label htmlFor="title" className="form-label">Event Title</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      id="title" 
                      name="title"
                      value={newEvent.title}
                      onChange={handleInputChange}
                      required
                      disabled={addingEvent}
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="date" className="form-label">Event Date</label>
                    <input 
                      type="date" 
                      className="form-control" 
                      id="date" 
                      name="date"
                      value={newEvent.date}
                      onChange={handleInputChange}
                      required
                      disabled={addingEvent}
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="location" className="form-label">Location</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      id="location" 
                      name="location"
                      value={newEvent.location}
                      onChange={handleInputChange}
                      required
                      disabled={addingEvent}
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="organizer" className="form-label">Organizer</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      id="organizer" 
                      name="organizer"
                      value={newEvent.organizer}
                      onChange={handleInputChange}
                      required
                      disabled={addingEvent}
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="description" className="form-label">Description</label>
                    <textarea 
                      className="form-control" 
                      id="description" 
                      name="description"
                      value={newEvent.description}
                      onChange={handleInputChange}
                      rows="3"
                      required
                      disabled={addingEvent}
                    ></textarea>
                  </div>
                  <button 
                    type="submit" 
                    className="btn btn-success w-100" 
                    disabled={addingEvent}
                  >
                    {addingEvent ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Adding Event...
                      </>
                    ) : 'Add Event'}
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-8">
            <h2 className="mb-3">Upcoming Events</h2>
            {loading ? (
              <div className="d-flex justify-content-center my-5">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            ) : events.length === 0 ? (
              <div className="alert alert-info">No events scheduled</div>
            ) : (
              <div className="row">
                {events.map(event => (
                  <div key={event.id} className="col-md-6 mb-4">
                    <div className="card h-100 shadow">
                      {editing === event.id ? (
                        <div className="card-body">
                          <form onSubmit={handleUpdateEvent}>
                            <div className="mb-2">
                              <label className="form-label">Event Title</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                name="title"
                                value={editData.title}
                                onChange={handleEditChange}
                                required
                                disabled={updatingId === event.id}
                              />
                            </div>
                            <div className="mb-2">
                              <label className="form-label">Date</label>
                              <input 
                                type="date" 
                                className="form-control" 
                                name="date"
                                value={editData.date}
                                onChange={handleEditChange}
                                required
                                disabled={updatingId === event.id}
                              />
                            </div>
                            <div className="mb-2">
                              <label className="form-label">Location</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                name="location"
                                value={editData.location}
                                onChange={handleEditChange}
                                required
                                disabled={updatingId === event.id}
                              />
                            </div>
                            <div className="mb-2">
                              <label className="form-label">Organizer</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                name="organizer"
                                value={editData.organizer}
                                onChange={handleEditChange}
                                required
                                disabled={updatingId === event.id}
                              />
                            </div>
                            <div className="mb-2">
                              <label className="form-label">Description</label>
                              <textarea 
                                className="form-control" 
                                name="description"
                                value={editData.description}
                                onChange={handleEditChange}
                                rows="2"
                                required
                                disabled={updatingId === event.id}
                              ></textarea>
                            </div>
                            <div className="d-flex gap-2">
                              <button 
                                type="submit" 
                                className="btn btn-success flex-grow-1"
                                disabled={updatingId === event.id}
                              >
                                {updatingId === event.id ? (
                                  <>
                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                    Saving...
                                  </>
                                ) : 'Save'}
                              </button>
                              <button 
                                type="button" 
                                className="btn btn-secondary"
                                onClick={() => setEditing(null)}
                                disabled={updatingId === event.id}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </div>
                      ) : (
                        <>
                          <div className="card-header bg-success text-white">
                            <h5 className="mb-0">{event.title}</h5>
                          </div>
                          <div className="card-body">
                            <p><strong>Date:</strong> {new Date(event.date).toLocaleDateString()}</p>
                            <p><strong>Location:</strong> {event.location}</p>
                            <p><strong>Organizer:</strong> {event.organizer}</p>
                            <p>{event.description}</p>
                            <div className="d-flex gap-2 mt-3">
                              <button 
                                className="btn btn-outline-success flex-grow-1"
                                onClick={() => startEditing(event)}
                                disabled={deletingId === event.id}
                              >
                                Edit
                              </button>
                              <button 
                                className="btn btn-outline-danger"
                                onClick={() => handleDeleteEvent(event.id)}
                                disabled={deletingId === event.id}
                              >
                                {deletingId === event.id ? (
                                  <>
                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                    Deleting...
                                  </>
                                ) : 'Delete'}
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="bg-success text-white py-3 text-center fixed-bottom">
        <p className="mb-0">&copy; 2025 Hunyani Paper and Packaging. All Rights Reserved.</p>
      </footer>
    </div>
  );
};

export default EventsPlanning; 