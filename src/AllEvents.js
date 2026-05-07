import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listEvents } from './api/events';
import styled from 'styled-components';
import { FiCalendar, FiMapPin, FiUser } from 'react-icons/fi';

const Container = styled.div`
  background-color: #f5f5f5;
  min-height: 100vh;
`;

const Header = styled.header`
  background-color: #4caf50;
  color: white;
  padding: 1rem 0;
  margin-bottom: 2rem;
`;

const EventCard = styled.div`
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  margin-bottom: 1rem;
  transition: transform 0.2s;
  overflow: hidden;
  height: 100%;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.15);
  }
`;

const EventHeader = styled.div`
  background-color: #4caf50;
  color: white;
  padding: 1rem;
  font-weight: bold;
`;

const EventBody = styled.div`
  padding: 1rem;
`;

const EventDate = styled.div`
  display: inline-block;
  background-color: #e8f5e9;
  color: #2e7d32;
  padding: 0.3rem 0.5rem;
  border-radius: 4px;
  font-size: 0.8rem;
  margin-bottom: 0.5rem;
  display: flex;
  align-items: center;
  width: fit-content;
`;

const TabButton = styled.button`
  background-color: ${props => props.active ? '#4caf50' : 'white'};
  color: ${props => props.active ? 'white' : '#4caf50'};
  border: 1px solid #4caf50;
  padding: 0.5rem 1rem;
  margin-right: 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background-color: ${props => props.active ? '#3d8b40' : '#e8f5e9'};
  }
`;

const EventInfo = styled.div`
  display: flex;
  align-items: center;
  color: #666;
  margin-bottom: 0.3rem;
  font-size: 0.9rem;
`;

const AllEvents = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming');  // 'upcoming', 'past', 'all'

  useEffect(() => {
    fetchEvents(filter);
  }, [filter]);

  const fetchEvents = async (eventFilter) => {
    try {
      setLoading(true);
      const eventsData = await listEvents({ filter: eventFilter });
      setEvents(eventsData);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return (
    <Container>
      <Header>
        <div className="container">
          <div className="d-flex justify-content-between align-items-center">
            <h1>Company Events</h1>
            <Link to="/dashboard" className="btn btn-light">Back to Dashboard</Link>
          </div>
        </div>
      </Header>

      <div className="container mb-5">
        <div className="mb-4">
          <div className="d-flex mb-4">
            <TabButton 
              active={filter === 'upcoming'} 
              onClick={() => handleFilterChange('upcoming')}
            >
              Upcoming Events
            </TabButton>
            <TabButton 
              active={filter === 'past'} 
              onClick={() => handleFilterChange('past')}
            >
              Past Events
            </TabButton>
            <TabButton 
              active={filter === 'all'} 
              onClick={() => handleFilterChange('all')}
            >
              All Events
            </TabButton>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="alert alert-info">
            No {filter === 'all' ? '' : filter} events found.
          </div>
        ) : (
          <div className="row">
            {events.map(event => (
              <div key={event.id} className="col-md-4 mb-4">
                <EventCard>
                  <EventHeader>
                    <h5 className="m-0">{event.title}</h5>
                  </EventHeader>
                  <EventBody>
                    <EventDate>
                      <FiCalendar className="me-1" /> {formatDate(event.date)}
                    </EventDate>
                    <p className="mb-3">{event.description}</p>
                    <EventInfo>
                      <FiMapPin className="me-2" /> {event.location}
                    </EventInfo>
                    <EventInfo>
                      <FiUser className="me-2" /> Organized by: {event.organizer}
                    </EventInfo>
                  </EventBody>
                </EventCard>
              </div>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
};

export default AllEvents; 