import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listPublicNotices } from './api/notices';
import { listPublicEvents } from './api/events';
import './LandingPage.css';

const LandingPage = () => {
  const [notices, setNotices] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eventsLoading, setEventsLoading] = useState(true);

  useEffect(() => {
    const fetchRecentNotices = async () => {
      try {
        const noticesData = await listPublicNotices(3);
        const normalized = noticesData.map((n) => {
          let dateStr = n.date;
          if (n.date?.toDate) dateStr = n.date.toDate().toISOString().split('T')[0];
          else if (typeof n.date === 'string') dateStr = n.date.split('T')[0];
          return { ...n, date: dateStr };
        });
        setNotices(normalized);
      } catch (error) {
        console.error('Error fetching notices:', error);
      } finally {
        setLoading(false);
      }
    };

    const fetchEvents = async () => {
      try {
        setEventsLoading(true);
        const eventsList = await listPublicEvents({ filter: 'upcoming', limit: 20 });
        const today = new Date().toISOString().split('T')[0];
        const upcoming = eventsList
          .filter((e) => e.date >= today)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(0, 3);
        setEvents(upcoming);
      } catch (error) {
        console.error('Error fetching events:', error);
      } finally {
        setEventsLoading(false);
      }
    };

    fetchRecentNotices();
    fetchEvents();
  }, []);

  const formatEventDate = (dateString) => {
    try {
      const [year, month, day] = dateString.split('-');
      const date = new Date(year, month - 1, day);
      return date.toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch (error) {
      console.error('Error formatting date:', dateString, error);
      return dateString;
    }
  };

  return (
    <div className="landing-page">
      <nav className="landing-nav">
        <div className="logo">HUNYANI</div>
        <Link to="/login" className="nav-login-btn">Login</Link>
      </nav>

      <main className="hero-section">
        <div className="hero-content">
          <h1 className="animate-fade-in">Transform Your HR Management</h1>
          <p className="hero-subtitle">Streamline your workforce management with Hunyani's comprehensive HR solution</p>
          <Link to="/login" className="cta-button">Get Started</Link>
        </div>

        <div className="notices-section">
          <h2>Recent Company Updates</h2>
          <div className="notices-container">
            {loading ? (
              <div className="notice-loading">
                <div className="spinner"></div>
                <p>Loading recent updates...</p>
              </div>
            ) : notices.length > 0 ? (
              notices.map((notice) => (
                <div key={notice.id} className="notice-card">
                  <h3>{notice.title}</h3>
                  <p>{notice.content}</p>
                  <div className="notice-footer">
                    <span className="notice-date">{notice.date}</span>
                    <span className="notice-author">By {notice.author}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-content">No recent updates available.</p>
            )}
          </div>
        </div>

        <div className="events-section">
          <h2>Upcoming Events</h2>
          <div className="events-container">
            {eventsLoading ? (
              <div className="notice-loading">
                <div className="spinner"></div>
                <p>Loading events...</p>
              </div>
            ) : events.length > 0 ? (
              events.map((event) => (
                <div key={event.id} className="event-card">
                  <h3>{event.title}</h3>
                  <p>{event.description}</p>
                  <div className="event-footer">
                    <span>{formatEventDate(event.date)}</span>
                    <span>{event.location}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-content">No upcoming events scheduled.</p>
            )}
          </div>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <i className="fas fa-users" />
            <h3>Employee Management</h3>
            <p>Centralize profiles, roles, and records in one place.</p>
          </div>
          <div className="feature-card">
            <i className="fas fa-calendar-check" />
            <h3>Leave &amp; Events</h3>
            <p>Plan time off and keep everyone informed.</p>
          </div>
          <div className="feature-card">
            <i className="fas fa-file-alt" />
            <h3>Documents</h3>
            <p>Secure access to policies and HR documents.</p>
          </div>
        </div>
      </main>

      <section className="benefits-section">
        <h2>Why Hunyani</h2>
        <div className="benefits-container">
          <div className="benefit-item">
            <h3>Simple</h3>
            <p>Built for teams that need clarity without complexity.</p>
          </div>
          <div className="benefit-item">
            <h3>Connected</h3>
            <p>Notices, events, and requests stay aligned.</p>
          </div>
          <div className="benefit-item">
            <h3>Secure</h3>
            <p>Your people data stays behind authenticated access.</p>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <p>&copy; {new Date().getFullYear()} Hunyani. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
