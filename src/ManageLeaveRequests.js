import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { logoutApi } from './api/auth';
import { getEmployee, getEmployeeByEmail, listPayrollEmployees, listTeamEmployees } from './api/employees';
import {
  listHodLeaveInbox,
  hodApproveLeaveRequest,
  hodRejectLeaveRequest,
  listHrLeaveInbox,
  hrApproveLeaveRequest,
  hrRejectLeaveRequest,
  listWagesApprovedLeaveRequests,
} from './api/leaveRequests';
import styled from 'styled-components';
import Swal from 'sweetalert2';
import NotificationsWidget from './NotificationsWidget';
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
    default: return status || 'N/A';
  }
};

const Button = styled.button`
  background-color: ${props => props.variant === 'approve' ? '#4caf50' : props.variant === 'reject' ? '#f44336' : '#2196f3'};
  color: white;
  border: none;
  border-radius: 4px;
  padding: 6px 12px;
  font-size: 14px;
  cursor: pointer;
  margin-right: 8px;
  
  &:hover {
    background-color: ${props => props.variant === 'approve' ? '#388e3c' : props.variant === 'reject' ? '#d32f2f' : '#1976d2'};
  }
  
  &:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
`;

const SearchContainer = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
`;

const SearchInput = styled.input`
  flex: 1;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
`;

const FilterSelect = styled.select`
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
`;

const DetailRow = styled.div`
  display: flex;
  margin-bottom: 12px;
`;

const DetailLabel = styled.div`
  font-weight: bold;
  width: 200px;
`;

const DetailValue = styled.div`
  flex: 1;
`;

const ManageLeaveRequests = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [activeTab, setActiveTab] = useState('allRequests');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [userData, setUserData] = useState(null);
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [visibleEmployees, setVisibleEmployees] = useState([]);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        if (!currentUser) {
          navigate('/');
          return;
        }

        setUserData(currentUser);
        let emp = null;
        try {
          emp = await getEmployee(currentUser.uid);
        } catch {
          if (currentUser.email) {
            emp = await getEmployeeByEmail(currentUser.email);
          }
        }
        if (!emp) {
          navigate('/login', { replace: true });
          return;
        }
        setEmployeeProfile(emp);
        await fetchLeaveRequests(emp.role);
        await fetchVisibleEmployees(emp.role);
      } catch (error) {
        console.error('Error checking auth:', error);
        navigate('/login', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, currentUser]);

  const fetchLeaveRequests = async (roleOverride) => {
    try {
      const role = roleOverride || employeeProfile?.role;
      let requests = [];

      if (role === 'hod') {
        requests = await listHodLeaveInbox();
      } else if (role === 'hr') {
        requests = await listHrLeaveInbox();
      } else if (role === 'wages') {
        requests = await listWagesApprovedLeaveRequests();
      } else {
        requests = [];
      }

      setLeaveRequests(requests);
      setFilteredRequests(requests);
    } catch (error) {
      console.error('Error fetching leave requests:', error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to fetch leave requests.',
        icon: 'error',
        confirmButtonColor: '#4caf50',
      });
    }
  };

  const fetchVisibleEmployees = async (roleOverride) => {
    const role = roleOverride || employeeProfile?.role;
    if (role === 'hod') {
      setVisibleEmployees(await listTeamEmployees());
      return;
    }
    if (role === 'wages') {
      setVisibleEmployees(await listPayrollEmployees());
      return;
    }
    setVisibleEmployees([]);
  };

  useEffect(() => {
    // Apply filters when searchQuery or statusFilter changes
    const applyFilters = () => {
      let filtered = [...leaveRequests];

      // Apply status filter
      if (statusFilter !== 'All') {
        filtered = filtered.filter(request => request.status === statusFilter);
      }

      // Apply search query (case insensitive)
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(request =>
          (request.employeeName && request.employeeName.toLowerCase().includes(query)) ||
          (request.department && request.department.toLowerCase().includes(query)) ||
          (request.position && request.position.toLowerCase().includes(query)) ||
          (request.leaveType && request.leaveType.toLowerCase().includes(query))
        );
      }

      setFilteredRequests(filtered);
    };

    applyFilters();
  }, [leaveRequests, searchQuery, statusFilter]);

  const handleLogout = async () => {
    try {
      await logoutApi();          // clears token internally
      window.location.replace('/login'); // hard reload: resets history & state
    } catch (error) {
      console.error('Logout error:', error);
      window.location.replace('/login'); // force logout even on error
    }
  };

  const handleApproveRequest = async (id) => {
    await updateRequestStatus(id, 'approve');
  };

  const handleRejectRequest = async (id) => {
    try {
      setProcessing(true);

      // First prompt for rejection reason
      const { value: rejectionReason } = await Swal.fire({
        title: 'Reject Leave Request',
        input: 'textarea',
        inputLabel: 'Reason for Rejection',
        inputPlaceholder: 'Enter the reason for rejecting this leave request...',
        inputAttributes: {
          'aria-label': 'Rejection reason'
        },
        showCancelButton: true,
        inputValidator: (value) => {
          if (!value) {
            return 'You need to provide a reason for rejection!';
          }
        }
      });

      if (!rejectionReason) {
        setProcessing(false);
        return;
      }

      // Confirm rejection
      const result = await Swal.fire({
        title: 'Reject this leave request?',
        text: 'This will reject the leave request and notify the employee.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#f44336',
        cancelButtonColor: '#9e9e9e',
        confirmButtonText: 'Yes, Reject',
        cancelButtonText: 'Cancel'
      });

      if (!result.isConfirmed) {
        setProcessing(false);
        return;
      }

      const role = employeeProfile?.role;
      if (role === 'hod') {
        await hodRejectLeaveRequest(id, rejectionReason);
      } else if (role === 'hr') {
        await hrRejectLeaveRequest(id, rejectionReason);
      } else {
        throw new Error('This account cannot reject leave requests.');
      }

      // Show success message
      Swal.fire({
        title: 'Success!',
        text: 'Leave request has been rejected.',
        icon: 'success',
        confirmButtonColor: '#4caf50'
      });

      // Refresh leave requests
      await fetchLeaveRequests();

      // Reset selected request if it was updated
      if (selectedRequest && selectedRequest.id === id) {
        await fetchLeaveRequests();
        const updated = leaveRequests.find((r) => r.id === id);
        if (updated) setSelectedRequest(updated);
      }
    } catch (error) {
      console.error("Error rejecting leave request:", error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to reject leave request.',
        icon: 'error',
        confirmButtonColor: '#4caf50'
      });
    } finally {
      setProcessing(false);
    }
  };

  const updateRequestStatus = async (id, action) => {
    try {
      setProcessing(true);

      const leaveRequest = leaveRequests.find((r) => r.id === id);
      if (!leaveRequest) throw new Error('Leave request not found');

      const numberOfDays = leaveRequest.numberOfDays || 0;
      const employeeId = leaveRequest.employeeId;

      const role = employeeProfile?.role;

      if (action === 'approve') {
        // HR approval will update balances server-side; HOD approval escalates to HR.
        let currentLeaveBalance = 0;
        if (role === 'hr') {
          try {
            const emp = await getEmployee(employeeId);
            currentLeaveBalance = emp.leaveBalance || 0;
          } catch {
            currentLeaveBalance = 0;
          }
        }

        const result = await Swal.fire({
          title: role === 'hod' ? 'Approve and forward to HR?' : 'Approve this leave request?',
          html: `
            <p>Days requested: <strong>${numberOfDays} days</strong></p>
            ${role === 'hr' ? `<p>Employee's current leave balance: <strong>${currentLeaveBalance} days</strong></p>` : ''}
          `,
          icon: 'question',
          showCancelButton: true,
          confirmButtonColor: '#4caf50',
          cancelButtonColor: '#9e9e9e',
          confirmButtonText: role === 'hod' ? 'Yes, Forward to HR' : 'Yes, Approve',
          cancelButtonText: 'Cancel',
        });

        if (!result.isConfirmed) {
          setProcessing(false);
          return;
        }

        if (role === 'hod') {
          await hodApproveLeaveRequest(id);
        } else if (role === 'hr') {
          await hrApproveLeaveRequest(id);
        } else {
          throw new Error('This account cannot approve leave requests.');
        }
      } else {
        throw new Error('Unsupported action.');
      }

      Swal.fire({
        title: 'Success!',
        text: role === 'hod' ? 'Leave request forwarded to HR.' : 'Leave request approved.',
        icon: 'success',
        confirmButtonColor: '#4caf50',
      });

      await fetchLeaveRequests();

      if (selectedRequest && selectedRequest.id === id) {
        const updated = leaveRequests.find((r) => r.id === id);
        if (updated) setSelectedRequest(updated);
      }
    } catch (error) {
      console.error('Error processing leave request:', error);
      Swal.fire({
        title: 'Error!',
        text: `Failed to process leave request: ${error.message}`,
        icon: 'error',
        confirmButtonColor: '#4caf50',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setActiveTab('requestDetails');
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    if (timestamp.toDate) return timestamp.toDate().toLocaleDateString();
    const d = new Date(timestamp);
    return Number.isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString();
  };

  const actorDisplay = (actor) => {
    if (!actor) return 'N/A';
    const full = `${actor.name || ''} ${actor.surname || ''}`.trim();
    return full || actor.email || 'N/A';
  };

  if (loading) {
    return (
      <DashboardContainer>
        <RoleSidebar activeKey="leave-approvals" />
        <MainContent>
          <div className="text-center p-5">Loading leave requests...</div>
        </MainContent>
      </DashboardContainer>
    );
  }

  return (
    <DashboardContainer>
      <RoleSidebar activeKey="leave-approvals" />

      <MainContent>
        <Header>
          <PageTitle>
            {employeeProfile?.role === 'hod'
              ? 'HOD Leave Approvals'
              : employeeProfile?.role === 'hr'
                ? 'HR Leave Approvals'
                : employeeProfile?.role === 'wages'
                  ? 'Wages: Approved Leave Requests'
                  : 'Leave Requests'}
          </PageTitle>
          <UserInfo>
            <UserName>{userData?.email}</UserName>
            <LogoutButton onClick={handleLogout}>Logout</LogoutButton>
          </UserInfo>
        </Header>

        <NotificationsWidget limit={10} />

        {(employeeProfile?.role === 'hod' || employeeProfile?.role === 'wages') && (
          <Card>
            <h4>{employeeProfile?.role === 'hod' ? 'My Team' : 'Payroll Employee View'}</h4>
            {visibleEmployees.length === 0 ? (
              <p>No employee records available.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Name</Th>
                    <Th>Department</Th>
                    <Th>Position</Th>
                    <Th>Leave Balance</Th>
                    <Th>Leave Days Taken</Th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEmployees.map((emp) => (
                    <tr key={emp.id}>
                      <Td>{`${emp.name || ''} ${emp.surname || ''}`.trim()}</Td>
                      <Td>{emp.department || 'N/A'}</Td>
                      <Td>{emp.position || 'N/A'}</Td>
                      <Td>{emp.leaveBalance ?? emp.leave_balance ?? 0}</Td>
                      <Td>{emp.leaveDaysTaken ?? emp.leave_days_taken ?? 0}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        )}

        <TabContainer>
          <Tab
            active={activeTab === 'allRequests'}
            onClick={() => setActiveTab('allRequests')}
          >
            All Requests
          </Tab>
          {selectedRequest && (
            <Tab
              active={activeTab === 'requestDetails'}
              onClick={() => setActiveTab('requestDetails')}
            >
              Request Details
            </Tab>
          )}
        </TabContainer>

        {activeTab === 'allRequests' && (
          <>
            <Card>
              <SearchContainer>
                <SearchInput
                  type="text"
                  placeholder="Search by employee name, department, position..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <FilterSelect
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="pending_hod">Pending HOD</option>
                  <option value="pending_hr">Pending HR</option>
                  <option value="approved">Approved</option>
                  <option value="rejected_by_hod">Rejected by HOD</option>
                  <option value="rejected_by_hr">Rejected by HR</option>
                </FilterSelect>
              </SearchContainer>
            </Card>

            <Card>
              {filteredRequests.length === 0 ? (
                <p>No leave requests found.</p>
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Employee</Th>
                      <Th>Department</Th>
                      <Th>Leave Type</Th>
                      <Th>Duration</Th>
                      <Th>Status</Th>
                      <Th>Applied On</Th>
                      <Th>Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.map((request) => (
                      <tr key={request.id}>
                        <Td>{request.employeeName || 'N/A'}</Td>
                        <Td>{request.department || 'N/A'}</Td>
                        <Td>{request.leaveType}</Td>
                        <Td>
                          {formatDate(request.startDate)} to {formatDate(request.endDate)}
                          <br />
                          <small>({request.numberOfDays} days)</small>
                        </Td>
                        <Td>
                          <Badge status={request.status}>{prettyStatus(request.status)}</Badge>
                        </Td>
                        <Td>{formatDate(request.createdAt)}</Td>
                        <Td>
                          <Button
                            variant="view"
                            onClick={() => handleViewDetails(request)}
                          >
                            View
                          </Button>
                          {(employeeProfile?.role === 'hod' && request.status === 'pending_hod') && (
                            <>
                              <Button
                                variant="approve"
                                onClick={() => handleApproveRequest(request.id)}
                                disabled={processing}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="reject"
                                onClick={() => handleRejectRequest(request.id)}
                                disabled={processing}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {(employeeProfile?.role === 'hr' && request.status === 'pending_hr') && (
                            <>
                              <Button
                                variant="approve"
                                onClick={() => handleApproveRequest(request.id)}
                                disabled={processing}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="reject"
                                onClick={() => handleRejectRequest(request.id)}
                                disabled={processing}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          </>
        )}

        {activeTab === 'requestDetails' && selectedRequest && (
          <Card>
            <h3 className="mb-4">Leave Request Details</h3>

            <div className="mb-4">
              <h5 className="text-success mb-3">Employee Information</h5>
              <DetailRow>
                <DetailLabel>Employee Name:</DetailLabel>
                <DetailValue>{selectedRequest.employeeName || 'N/A'}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Department:</DetailLabel>
                <DetailValue>{selectedRequest.department || 'N/A'}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Position:</DetailLabel>
                <DetailValue>{selectedRequest.position || 'N/A'}</DetailValue>
              </DetailRow>
            </div>

            <div className="mb-4">
              <h5 className="text-success mb-3">Leave Information</h5>
              <DetailRow>
                <DetailLabel>Leave Type:</DetailLabel>
                <DetailValue>{selectedRequest.leaveType}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Start Date:</DetailLabel>
                <DetailValue>{formatDate(selectedRequest.startDate)}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>End Date:</DetailLabel>
                <DetailValue>{formatDate(selectedRequest.endDate)}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Number of Days:</DetailLabel>
                <DetailValue>{selectedRequest.numberOfDays}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Reason:</DetailLabel>
                <DetailValue>{selectedRequest.reason}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Covering Person:</DetailLabel>
                <DetailValue>{selectedRequest.coveringPerson || 'N/A'}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Contact During Leave:</DetailLabel>
                <DetailValue>{selectedRequest.contactDuringLeave || 'N/A'}</DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Supporting Document:</DetailLabel>
                <DetailValue>
                  {selectedRequest.hasSupportingDocument ? 'Yes (View Document)' : 'No document provided'}
                </DetailValue>
              </DetailRow>
            </div>

            <div className="mb-4">
              <h5 className="text-success mb-3">Status Information</h5>
              <DetailRow>
                <DetailLabel>Current Status:</DetailLabel>
                <DetailValue>
                  <Badge status={selectedRequest.status}>{prettyStatus(selectedRequest.status)}</Badge>
                </DetailValue>
              </DetailRow>
              <DetailRow>
                <DetailLabel>Applied On:</DetailLabel>
                <DetailValue>{formatDate(selectedRequest.createdAt)}</DetailValue>
              </DetailRow>
              {selectedRequest.hodApprovedByUser && (
                <>
                  <DetailRow>
                    <DetailLabel>HOD Approved By:</DetailLabel>
                    <DetailValue>{actorDisplay(selectedRequest.hodApprovedByUser)}</DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>HOD Approved On:</DetailLabel>
                    <DetailValue>{formatDate(selectedRequest.hodApprovedAt)}</DetailValue>
                  </DetailRow>
                </>
              )}
              {selectedRequest.hodRejectedByUser && (
                <>
                  <DetailRow>
                    <DetailLabel>HOD Rejected By:</DetailLabel>
                    <DetailValue>{actorDisplay(selectedRequest.hodRejectedByUser)}</DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>HOD Rejected On:</DetailLabel>
                    <DetailValue>{formatDate(selectedRequest.hodRejectedAt)}</DetailValue>
                  </DetailRow>
                </>
              )}
              {selectedRequest.hrApprovedByUser && (
                <>
                  <DetailRow>
                    <DetailLabel>HR Approved By:</DetailLabel>
                    <DetailValue>{actorDisplay(selectedRequest.hrApprovedByUser)}</DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>HR Approved On:</DetailLabel>
                    <DetailValue>{formatDate(selectedRequest.hrApprovedAt)}</DetailValue>
                  </DetailRow>
                </>
              )}
              {selectedRequest.hrRejectedByUser && (
                <>
                  <DetailRow>
                    <DetailLabel>HR Rejected By:</DetailLabel>
                    <DetailValue>{actorDisplay(selectedRequest.hrRejectedByUser)}</DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>HR Rejected On:</DetailLabel>
                    <DetailValue>{formatDate(selectedRequest.hrRejectedAt)}</DetailValue>
                  </DetailRow>
                </>
              )}
              {selectedRequest.status === 'approved' && selectedRequest.leaveBalanceDeducted && (
                <>
                  <DetailRow>
                    <DetailLabel>Leave Balance Before:</DetailLabel>
                    <DetailValue>{selectedRequest.previousLeaveBalance || 0} days</DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>Days Deducted:</DetailLabel>
                    <DetailValue>{selectedRequest.leaveBalanceDeducted} days</DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>Leave Balance After:</DetailLabel>
                    <DetailValue>{selectedRequest.newLeaveBalance || 0} days</DetailValue>
                  </DetailRow>
                </>
              )}
            </div>

            {(employeeProfile?.role === 'hod' && selectedRequest.status === 'pending_hod') && (
              <div className="d-flex mt-4">
                <Button
                  variant="approve"
                  onClick={() => handleApproveRequest(selectedRequest.id)}
                  disabled={processing}
                  style={{ padding: '10px 20px', fontSize: '16px' }}
                >
                  Approve & Forward to HR
                </Button>
                <Button
                  variant="reject"
                  onClick={() => handleRejectRequest(selectedRequest.id)}
                  disabled={processing}
                  style={{ padding: '10px 20px', fontSize: '16px' }}
                >
                  Reject Leave Request
                </Button>
              </div>
            )}

            {(employeeProfile?.role === 'hr' && selectedRequest.status === 'pending_hr') && (
              <div className="d-flex mt-4">
                <Button
                  variant="approve"
                  onClick={() => handleApproveRequest(selectedRequest.id)}
                  disabled={processing}
                  style={{ padding: '10px 20px', fontSize: '16px' }}
                >
                  Approve Leave Request
                </Button>
                <Button
                  variant="reject"
                  onClick={() => handleRejectRequest(selectedRequest.id)}
                  disabled={processing}
                  style={{ padding: '10px 20px', fontSize: '16px' }}
                >
                  Reject Leave Request
                </Button>
              </div>
            )}

            <Button
              onClick={() => setActiveTab('allRequests')}
              style={{
                backgroundColor: '#9e9e9e',
                marginTop: '20px',
                padding: '10px 20px'
              }}
            >
              Back to All Requests
            </Button>
          </Card>
        )}
      </MainContent>
    </DashboardContainer>
  );
};

export default ManageLeaveRequests; 