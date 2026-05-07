import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { logoutApi } from './api/auth';
import { getEmployee, getEmployeeByEmail } from './api/employees';
import { listMyLeaveRequests, createLeaveRequest } from './api/leaveRequests';
import { ApiError } from './api/client';
import styled from 'styled-components';
import Swal from 'sweetalert2';
import { calculateWorkingDays, validateLeaveRequest } from './utils/dateUtils';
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

const Card = styled.div`
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 20px;
`;

const TabContainer = styled.div`
  display: flex;
  margin-bottom: 20px;
  border-bottom: 1px solid #e0e0e0;
`;

const Tab = styled.div`
  padding: 12px 24px;
  cursor: pointer;
  font-weight: ${props => props.active ? 'bold' : 'normal'};
  color: ${props => props.active ? '#4caf50' : '#333'};
  border-bottom: ${props => props.active ? '2px solid #4caf50' : 'none'};
`;

const FormGroup = styled.div`
  margin-bottom: 20px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 8px;
  font-weight: bold;
`;

const Input = styled.input`
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
`;

const Select = styled.select`
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
  min-height: 100px;
`;

const Button = styled.button`
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 12px 20px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  margin-top: 10px;
  
  &:hover {
    background-color: #388e3c;
  }
  
  &:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const Th = styled.th`
  text-align: left;
  padding: 12px;
  border-bottom: 2px solid #e0e0e0;
`;

const Td = styled.td`
  padding: 12px;
  border-bottom: 1px solid #e0e0e0;
`;

const Badge = styled.span`
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: bold;
  background-color: ${props => {
    switch (props.status) {
      case 'approved': return '#e8f5e9';
      case 'rejected_by_hod': return '#ffebee';
      case 'rejected_by_hr': return '#ffebee';
      case 'pending_hod': return '#fff8e1';
      case 'pending_hr': return '#fff8e1';
      default: return '#f5f5f5';
    }
  }};
  color: ${props => {
    switch (props.status) {
      case 'approved': return '#2e7d32';
      case 'rejected_by_hod': return '#c62828';
      case 'rejected_by_hr': return '#c62828';
      case 'pending_hod': return '#f57f17';
      case 'pending_hr': return '#f57f17';
      default: return '#616161';
    }
  }};
`;

const prettyStatus = (status) => {
  switch (status) {
    case 'pending_hod': return 'Pending HOD';
    case 'pending_hr': return 'Pending HR';
    case 'rejected_by_hod': return 'Rejected by HOD';
    case 'rejected_by_hr': return 'Rejected by HR';
    case 'approved': return 'Approved';
    default: return status || '-';
  }
};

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

const LeaveRequests = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('myRequests');
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [employeeData, setEmployeeData] = useState(null);
  const [showPasswordWarning, setShowPasswordWarning] = useState(false);

  // New leave request form state
  const [leaveType, setLeaveType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [numberOfDays, setNumberOfDays] = useState(0);
  const [reason, setReason] = useState('');
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [contactDuringLeave, setContactDuringLeave] = useState('');
  const [coveringPerson, setCoveringPerson] = useState('');
  const [supportingDocument, setSupportingDocument] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
        } catch (e) {
          if (!(e instanceof ApiError) || e.status !== 404) throw e;
        }
        if (!employeeInfo && currentUser.email) {
          employeeInfo = await getEmployeeByEmail(currentUser.email);
        }
        if (!employeeInfo) {
          console.error('No employee data found!');
          navigate('/login', { replace: true });
          return;
        }

        setEmployeeData(employeeInfo);

        if (employeeInfo.department) setDepartment(employeeInfo.department);
        if (employeeInfo.position) setPosition(employeeInfo.position);

        if (!employeeInfo.hasChangedPassword) {
          setShowPasswordWarning(true);
        }

        await fetchLeaveRequests();
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeeData();
  }, [navigate, currentUser]);

  const fetchLeaveRequests = async () => {
    try {
      const requests = await listMyLeaveRequests();
      setLeaveRequests(requests);
    } catch (error) {
      console.error('Error fetching leave requests:', error);
    }
  };

  const calculateDaysBetweenDates = (start, end) => {
    return calculateWorkingDays(start, end);
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return '-';
    if (typeof dateValue.toDate === 'function') {
      return dateValue.toDate().toLocaleDateString();
    }
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString();
    }
    return String(dateValue);
  };

  // Handle date changes and recalculate number of days
  const handleStartDateChange = (e) => {
    const newStartDate = e.target.value;
    setStartDate(newStartDate);
    setNumberOfDays(calculateDaysBetweenDates(newStartDate, endDate));
  };

  const handleEndDateChange = (e) => {
    const newEndDate = e.target.value;
    setEndDate(newEndDate);
    setNumberOfDays(calculateDaysBetweenDates(startDate, newEndDate));
  };

  // Handle file upload
  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setSupportingDocument(e.target.files[0]);
    }
  };

  const handleSubmitLeaveRequest = async (e) => {
    e.preventDefault();

    if (!leaveType || !startDate || !endDate || !reason || !coveringPerson) {
      Swal.fire({
        title: 'Error!',
        text: 'Please fill in all required fields',
        icon: 'error',
        confirmButtonColor: '#4caf50'
      });
      return;
    }

    // Validate date range
    const validation = validateLeaveRequest(startDate, endDate);
    if (!validation.isValid) {
      Swal.fire({
        title: 'Error!',
        text: validation.message,
        icon: 'error',
        confirmButtonColor: '#4caf50'
      });
      return;
    }

    setSubmitting(true);

    try {
      const user = currentUser;
      const workingDays = calculateWorkingDays(startDate, endDate);
      const now = new Date().toISOString();

      await createLeaveRequest({
        employeeId: user.uid,
        employeeName: `${employeeData.firstName} ${employeeData.lastName}`,
        department,
        position,
        leaveType,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        numberOfDays: workingDays,
        reason,
        contactDuringLeave: contactDuringLeave || '',
        coveringPerson,
        hasSupportingDocument: supportingDocument !== null,
        applyDate: now,
        createdAt: now,
      });

      // Upload supporting document if exists
      // Note: This is a simplified version. In a real application, you'd want to
      // upload the file to Firebase Storage and store the reference in the leave request

      // Reset form
      setLeaveType('');
      setStartDate('');
      setEndDate('');
      setNumberOfDays(0);
      setReason('');
      setContactDuringLeave('');
      setCoveringPerson('');
      setSupportingDocument(null);

      // Refresh leave requests
      await fetchLeaveRequests();

      // Switch to My Requests tab
      setActiveTab('myRequests');

      // Show success message with SweetAlert2
      Swal.fire({
        title: 'Success!',
        text: 'Leave request submitted successfully',
        icon: 'success',
        confirmButtonColor: '#4caf50'
      });
    } catch (error) {
      console.error("Error submitting leave request:", error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to submit leave request. Please try again.',
        icon: 'error',
        confirmButtonColor: '#4caf50'
      });
    } finally {
      setSubmitting(false);
    }
  };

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

  if (loading) {
    return (
      <DashboardContainer>
        <RoleSidebar activeKey="leave-requests" />
        <MainContent>
          <div className="text-center p-5">Loading leave requests...</div>
        </MainContent>
      </DashboardContainer>
    );
  }

  return (
    <DashboardContainer>
      <RoleSidebar activeKey="leave-requests" />

      <MainContent>
        <Header>
          <PageTitle>Leave Requests</PageTitle>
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

        <TabContainer>
          <Tab
            active={activeTab === 'myRequests'}
            onClick={() => setActiveTab('myRequests')}
          >
            My Requests
          </Tab>
          <Tab
            active={activeTab === 'newRequest'}
            onClick={() => setActiveTab('newRequest')}
          >
            New Request
          </Tab>
        </TabContainer>

        {activeTab === 'myRequests' && (
          <Card>
            {leaveRequests.length === 0 ? (
              <p>You haven't made any leave requests yet.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Leave Type</Th>
                    <Th>Start Date</Th>
                    <Th>End Date</Th>
                    <Th>Days</Th>
                    <Th>Covering Person</Th>
                    <Th>Apply Date</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {leaveRequests.map((request) => (
                    <tr key={request.id}>
                      <Td>{request.leaveType}</Td>
                      <Td>{formatDate(request.startDate)}</Td>
                      <Td>{formatDate(request.endDate)}</Td>
                      <Td>{request.numberOfDays || '-'}</Td>
                      <Td>{request.coveringPerson || '-'}</Td>
                      <Td>{request.applyDate ? formatDate(request.applyDate) : formatDate(request.createdAt)}</Td>
                      <Td>
                        <Badge status={request.status}>{prettyStatus(request.status)}</Badge>
                        {(request.status === 'rejected_by_hod' || request.status === 'rejected_by_hr') && request.rejectionReason && (
                          <i
                            className="bi bi-info-circle ms-2"
                            style={{ cursor: 'pointer', color: '#f44336' }}
                            onClick={() => {
                              Swal.fire({
                                title: 'Rejection Reason',
                                text: request.rejectionReason,
                                icon: 'info',
                                confirmButtonColor: '#4caf50'
                              });
                            }}
                          ></i>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        )}

        {activeTab === 'newRequest' && (
          <Card>
            <form onSubmit={handleSubmitLeaveRequest}>
              <FormGroup>
                <Label htmlFor="leaveType">Leave Type *</Label>
                <Select
                  id="leaveType"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  required
                >
                  <option value="">Select Leave Type</option>
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Maternity Leave">Maternity Leave</option>
                  <option value="Paternity Leave">Paternity Leave</option>
                  <option value="Bereavement Leave">Bereavement Leave</option>
                  <option value="Study Leave">Study Leave</option>
                  <option value="Personal Leave">Personal Leave</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                </Select>
              </FormGroup>

              <div style={{ display: 'flex', gap: '20px' }}>
                <FormGroup style={{ flex: 1 }}>
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Your department"
                  />
                </FormGroup>

                <FormGroup style={{ flex: 1 }}>
                  <Label htmlFor="position">Position</Label>
                  <Input
                    id="position"
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="Your position"
                  />
                </FormGroup>
              </div>

              <div style={{ display: 'flex', gap: '20px' }}>
                <FormGroup style={{ flex: 1 }}>
                  <Label htmlFor="startDate">Start Date *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={handleStartDateChange}
                    required
                  />
                </FormGroup>

                <FormGroup style={{ flex: 1 }}>
                  <Label htmlFor="endDate">End Date *</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={handleEndDateChange}
                    required
                  />
                </FormGroup>

                <FormGroup style={{ flex: 1 }}>
                  <Label htmlFor="numberOfDays">Number of Days</Label>
                  <Input
                    id="numberOfDays"
                    type="number"
                    value={numberOfDays}
                    readOnly
                  />
                </FormGroup>
              </div>

              <FormGroup>
                <Label htmlFor="reason">Reason / Leave Description *</Label>
                <TextArea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Please provide a reason for your leave request"
                  required
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="contactDuringLeave">Contact During Leave (Optional)</Label>
                <Input
                  id="contactDuringLeave"
                  type="text"
                  value={contactDuringLeave}
                  onChange={(e) => setContactDuringLeave(e.target.value)}
                  placeholder="Phone or email where you can be reached during leave"
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="coveringPerson">Covering Person / Alternate Contact *</Label>
                <Input
                  id="coveringPerson"
                  type="text"
                  value={coveringPerson}
                  onChange={(e) => setCoveringPerson(e.target.value)}
                  placeholder="Who will handle your duties while away"
                  required
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="supportingDocument">Supporting Document (Optional)</Label>
                <Input
                  id="supportingDocument"
                  type="file"
                  onChange={handleFileChange}
                />
                <small style={{ display: 'block', marginTop: '5px', color: '#666' }}>
                  Upload medical certificate, travel approval, or other relevant documents.
                </small>
              </FormGroup>

              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Leave Request'}
              </Button>
            </form>
          </Card>
        )}
      </MainContent>
    </DashboardContainer>
  );
};

export default LeaveRequests; 