import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from './api/client';
import { getContract, getEmployee } from './api/employees';
import RoleSidebar from './RoleSidebar';

const ContractDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contract, setContract] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const contractRes = await getContract(id);
        setContract(contractRes);
        if (contractRes?.employeeId) {
          const employeeRes = await getEmployee(contractRes.employeeId);
          setEmployee(employeeRes);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setError('Contract not found.');
        } else if (err instanceof ApiError && err.status === 403) {
          setError('You do not have access to this contract.');
        } else {
          setError('Failed to load contract details.');
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
        <RoleSidebar activeKey="employee-records" />
        <div className="container py-5 text-center" style={{ flex: 1 }}>
          <div className="spinner-border text-success" role="status" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
        <RoleSidebar activeKey="employee-records" />
        <div className="container py-5" style={{ flex: 1 }}>
          <div className="alert alert-danger">{error}</div>
          <button className="btn btn-outline-secondary" onClick={() => navigate('/manage-employees')}>
            Back to Employees
          </button>
        </div>
      </div>
    );
  }

  if (!contract) return null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
      <RoleSidebar activeKey="employee-records" />
      <div className="container py-4" style={{ flex: 1 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="text-success mb-0">Contract Details</h2>
        <div className="d-flex gap-2">
          {employee?.id && (
            <Link to={`/employees/${employee.id}`} className="btn btn-outline-primary">
              Employee Details
            </Link>
          )}
          <Link to="/manage-employees" className="btn btn-outline-secondary">
            Back to Employees
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-header bg-success text-white">Contract Information</div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-6">
              <p><strong>Contract Number:</strong> {contract.contractNumber}</p>
              <p><strong>From Date:</strong> {contract.fromDate}</p>
              <p><strong>To Date:</strong> {contract.toDate}</p>
              <p><strong>Status:</strong> {contract.status || 'active'}</p>
              <p>
                <strong>Contract Window:</strong>{' '}
                {contract.expired
                  ? 'Expired'
                  : `Active (${contract.remainingDays ?? 'N/A'} day(s) remaining)`}
              </p>
            </div>
            <div className="col-md-6">
              <p><strong>Employee:</strong> {employee ? `${employee.firstName} ${employee.lastName}` : contract.employeeId}</p>
              <p><strong>Employee ID:</strong> {employee?.employeeId || '-'}</p>
              <p><strong>Department:</strong> {employee?.department || '-'}</p>
              <p><strong>Position:</strong> {employee?.position || '-'}</p>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default ContractDetails;
