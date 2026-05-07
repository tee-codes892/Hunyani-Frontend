import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getEmployee, listEmployeeContracts } from './api/employees';
import RoleSidebar from './RoleSidebar';

const EmployeeContracts = () => {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [employeeRes, contractsRes] = await Promise.all([
          getEmployee(id),
          listEmployeeContracts(id),
        ]);
        setEmployee(employeeRes);
        setContracts(contractsRes);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="container py-5 text-center"><div className="spinner-border text-success" /></div>;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
      <RoleSidebar activeKey="employee-records" />
      <div className="container py-4" style={{ flex: 1 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="text-success mb-0">Employee Contracts</h3>
        {employee && <Link className="btn btn-outline-secondary" to={`/employees/${employee.id}`}>Back to Employee</Link>}
      </div>
      {employee && (
        <div className="alert alert-light">
          {employee.firstName} {employee.lastName} ({employee.employeeId})
        </div>
      )}
      {contracts.length === 0 ? (
        <div className="alert alert-info">No contracts available.</div>
      ) : (
        <div className="list-group">
          {contracts.map((contract) => (
            <Link key={contract.id} to={`/contracts/${contract.id}`} className="list-group-item list-group-item-action">
              <strong>{contract.contractNumber}</strong> - {contract.fromDate} to {contract.toDate}
              <div className="small text-muted mt-1">
                {contract.expired
                  ? 'Expired'
                  : `Remaining days: ${contract.remainingDays ?? 'N/A'}`} | Status: {contract.status || 'active'}
              </div>
            </Link>
          ))}
        </div>
      )}
      </div>
    </div>
  );
};

export default EmployeeContracts;
