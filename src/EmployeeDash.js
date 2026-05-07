import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { logoutApi } from './api/auth';
import { getEmployee, getEmployeeByEmail } from './api/employees';
import { listNoticesForMe } from './api/notices';
import { listEvents } from './api/events';
import styled from 'styled-components';
import { FiCalendar, FiMapPin } from 'react-icons/fi';
import RoleSidebar from './RoleSidebar';

const DashboardContainer = styled.div`
  display: flex;
  min-height: 100vh;
  background: #f5f5f5;
`;

const Sidebar = styled.div`
  width: 250px;
  background: #4caf50;
  color: white;
  padding: 20px 0;
`;

const MainContent = styled.div`
  flex: 1;
  padding: 20px;
  overflow-y: auto;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px 20px 20px;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 20px;
`;

const PageTitle = styled.h1`
  color: #333;
  margin: 0;
`;

const UserInfo = styled.div`
  text-align: right;
`;

const UserName = styled.p`
  font-weight: bold;
  margin: 0 0 5px 0;
`;

const LogoutButton = styled.button`
  background: none;
  border: none;
  color: #ff5722;
  cursor: pointer;
  text-decoration: underline;
`;

const MenuItem = styled.div`
  padding: 15px 20px;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover, &.active {
    background-color: #388e3c;
  }
`;

const MenuIcon = styled.i`
  margin-right: 10px;
`;

const DashboardCard = styled.div`
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 20px;
`;

const CardTitle = styled.h2`
  color: #333;
  margin-top: 0;
  border-bottom: 1px solid #eee;
  padding-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const WarningAlert = styled.div`
  background-color: #fff3e0;
  color: #e65100;
  border: 1px solid #ffcc80;
  border-radius: 4px;
  padding: 15px;
  margin-bottom: 20px;
`;

const AlertButton = styled.button`
  background-color: #ff9800;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 8px 15px;
  margin-top: 10px;
  cursor: pointer;
  font-weight: bold;
  
  &:hover {
    background-color: #f57c00;
  }
`;

const NoticeItem = styled.div`
  padding: 12px 15px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:last-child {
    border-bottom: none;
  }
  
  &:hover {
    background-color: #f9f9f9;
  }
`;

const NoticeDate = styled.div`
  font-size: 0.8rem;
  color: #757575;
  display: flex;
  align-items: center;
  margin-top: 4px;
`;

const NoticeTitle = styled.h5`
  margin: 0 0 5px 0;
  color: #4caf50;
`;

const ViewAllButton = styled.button`
  background: none;
  border: none;
  color: #4caf50;
  cursor: pointer;
  font-weight: 500;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  
  &:hover {
    color: #388e3c;
    text-decoration: underline;
  }
`;

const EventItem = styled(NoticeItem)`
  border-left: 3px solid #4caf50;
  padding-left: 12px;
`;

const EventTitle = styled(NoticeTitle)`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const EventLocation = styled.div`
  font-size: 0.8rem;
  color: #757575;
  display: flex;
  align-items: center;
  margin-top: 4px;
`;

const EmployeeDash = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, setCurrentUser } = useAuth();
  const [employeeData, setEmployeeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState(
    location.state?.activeSection || 'home'
  );
  const [showPasswordWarning, setShowPasswordWarning] = useState(false);
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  const fetchRelevantNotices = async () => {
    try {
      setLoadingNotices(true);
      const list = await listNoticesForMe();
      const noticesData = list.slice(0, 3).map((n) => {
        let dateStr = n.date;
        if (n.date?.toDate) dateStr = n.date.toDate().toISOString().split('T')[0];
        else if (typeof n.date === 'string') dateStr = n.date.split('T')[0];
        return { ...n, date: dateStr };
      });
      setNotices(noticesData);
    } catch (error) {
      console.error('Error fetching notices:', error);
    } finally {
      setLoadingNotices(false);
    }
  };

  const fetchUpcomingEvents = async () => {
    try {
      setLoadingEvents(true);
      const eventsData = await listEvents({ filter: 'upcoming', limit: 3 });
      setEvents(eventsData);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    const fetchEmployeeData = async () => {
      try {
        if (!currentUser) {
          navigate('/login', { replace: true });
          return;
        }

        let employeeInfo = null;
        try {
          employeeInfo = await getEmployee(currentUser.uid);
        } catch {
          /* try by email */
        }
        if (!employeeInfo && currentUser.email) {
          try {
            employeeInfo = await getEmployeeByEmail(currentUser.email);
          } catch {
            console.error('No employee data found!');
            navigate('/login', { replace: true });
            return;
          }
        }
        if (!employeeInfo) {
          navigate('/login', { replace: true });
          return;
        }

        if (!employeeInfo.hasChangedPassword) {
          setShowPasswordWarning(true);
        }

        setEmployeeData(employeeInfo);

        await fetchRelevantNotices();
        await fetchUpcomingEvents();
      } catch (error) {
        console.error('Error fetching employee data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeeData();
  }, [navigate, currentUser]);

  const handleLogout = async () => {
    try {
      await logoutApi();          // clears token internally
      window.location.replace('/login'); // hard reload: resets history & state
    } catch (error) {
      console.error('Logout error:', error);
      window.location.replace('/login'); // force logout even on error
    }
  };

  const handleChangePassword = () => {
    navigate('/change-password');
  };

  const handleViewAllNotices = () => {
    navigate('/notices');
  };

  const handleNoticeClick = (noticeId) => {
    navigate(`/notices/${noticeId}`);
  };

  const handleViewAllEvents = () => {
    navigate('/events');
  };

  const handleViewQuiz = () => {
    navigate('/view-quiz');
  };

  if (loading) {
    return (
      <DashboardContainer>
        <RoleSidebar activeKey="home" />
        <MainContent>
          <div className="text-center p-5">Loading employee dashboard...</div>
        </MainContent>
      </DashboardContainer>
    );
  }

  return (
    <DashboardContainer>
      <RoleSidebar activeKey={activeSection === 'profile' ? 'profile' : 'home'} />

      <MainContent>
        <Header>
          <PageTitle>
            {activeSection === 'home' && 'Employee Dashboard'}
            {activeSection === 'leave' && 'Leave Requests'}
            {activeSection === 'profile' && 'My Profile'}
          </PageTitle>

          <UserInfo>
            {employeeData && (
              <UserName>{employeeData.firstName} {employeeData.lastName}</UserName>
            )}
            <LogoutButton onClick={handleLogout}>Logout</LogoutButton>
          </UserInfo>
        </Header>

        {showPasswordWarning && (
          <WarningAlert>
            <h5><i className="bi bi-exclamation-triangle-fill me-2"></i> Security Alert</h5>
            <p>You are still using the default password. For security reasons, please change your password immediately.</p>
            <AlertButton onClick={handleChangePassword}>Change Password Now</AlertButton>
          </WarningAlert>
        )}

        {activeSection === 'home' && (
          <>
            <div className="row">
              <div className="col-md-6">
                <DashboardCard>
                  <CardTitle>Welcome, {employeeData?.firstName}!</CardTitle>
                  <p>Employee ID: {employeeData?.employeeId}</p>
                  <p>Department: {employeeData?.department}</p>
                  <p>Position: {employeeData?.position}</p>
                  <p><strong>Leave Balance:</strong> {employeeData?.leaveBalance || 0} days</p>
                  <AlertButton onClick={handleViewQuiz}>View Quiz</AlertButton>
                </DashboardCard>
              </div>

              <div className="col-md-6">
                <DashboardCard>
                  <CardTitle>
                    <span>Announcements</span>
                    <ViewAllButton onClick={handleViewAllNotices}>
                      View All <i className="bi bi-arrow-right ms-1"></i>
                    </ViewAllButton>
                  </CardTitle>

                  {loadingNotices ? (
                    <div className="text-center py-3">
                      <div className="spinner-border text-success spinner-border-sm" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted small">Loading notices...</p>
                    </div>
                  ) : notices.length === 0 ? (
                    <p>No new announcements at this time.</p>
                  ) : (
                    <div>
                      {notices.map(notice => (
                        <NoticeItem
                          key={notice.id}
                          onClick={() => handleNoticeClick(notice.id)}
                        >
                          <NoticeTitle>{notice.title}</NoticeTitle>
                          <p className="mb-1">{notice.content.length > 100
                            ? `${notice.content.substring(0, 100)}...`
                            : notice.content}
                          </p>
                          <NoticeDate>
                            <FiCalendar size={12} className="me-1" /> {notice.date}
                          </NoticeDate>
                        </NoticeItem>
                      ))}
                    </div>
                  )}
                </DashboardCard>
              </div>
            </div>

            <div className="row">
              <div className="col-md-6">
                <DashboardCard>
                  <CardTitle>
                    <span>Upcoming Events</span>
                    <ViewAllButton onClick={handleViewAllEvents}>
                      View All <i className="bi bi-arrow-right ms-1"></i>
                    </ViewAllButton>
                  </CardTitle>

                  {loadingEvents ? (
                    <div className="text-center py-3">
                      <div className="spinner-border text-success spinner-border-sm" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted small">Loading events...</p>
                    </div>
                  ) : events.length === 0 ? (
                    <p>No upcoming events scheduled.</p>
                  ) : (
                    <div>
                      {events.map(event => (
                        <EventItem key={event.id}>
                          <EventTitle>
                            {event.title}
                            <span className="badge bg-success">{new Date(event.date).toLocaleDateString()}</span>
                          </EventTitle>
                          <p className="mb-1">
                            {event.description && event.description.length > 80
                              ? `${event.description.substring(0, 80)}...`
                              : event.description}
                          </p>
                          <div className="d-flex justify-content-between">
                            <EventLocation>
                              <FiMapPin size={12} className="me-1" /> {event.location}
                            </EventLocation>
                            <small className="text-muted">By: {event.organizer}</small>
                          </div>
                        </EventItem>
                      ))}
                    </div>
                  )}
                </DashboardCard>
              </div>
            </div>
          </>
        )}

        {activeSection === 'leave' && (
          <DashboardCard>
            <CardTitle>Leave Requests</CardTitle>
            <p>Your leave request information will appear here.</p>
          </DashboardCard>
        )}

        {activeSection === 'profile' && (
          <DashboardCard>
            <CardTitle>Personal Information</CardTitle>
            {employeeData && (
              <div>
                <p><strong>Name:</strong> {employeeData.firstName} {employeeData.lastName}</p>
                <p><strong>Email:</strong> {employeeData.email}</p>
                <p><strong>Phone:</strong> {employeeData.phone}</p>
                <p><strong>Department:</strong> {employeeData.department}</p>
                <p><strong>Position:</strong> {employeeData.position}</p>
                <p><strong>Employee ID:</strong> {employeeData.employeeId}</p>
                <p><strong>Start Date:</strong> {employeeData.startDate}</p>
                <p><strong>Leave Balance:</strong> {employeeData.leaveBalance || 0} days</p>
                {employeeData.address && <p><strong>Address:</strong> {employeeData.address}</p>}
              </div>
            )}
          </DashboardCard>
        )}
      </MainContent>
    </DashboardContainer>
  );
};

export default EmployeeDash; 