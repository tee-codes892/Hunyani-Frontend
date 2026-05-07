import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Select from 'react-select';
import Swal from 'sweetalert2';
import { getEmployee, getHodStaff, listEmployeeContracts, updateEmployee } from './api/employees';
import { ApiError } from './api/client';
import RoleSidebar from './RoleSidebar';

const EmployeeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [contracts, setContracts] = useState([]);
  const [hodOptions, setHodOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({
    type: 'other',
    hodId: '',
    contractNumber: '',
    fromDate: '',
    toDate: '',
  });

  const selectedHodOption = useMemo(
    () => hodOptions.find((option) => option.value === editData.hodId) || null,
    [editData.hodId, hodOptions]
  );

  const activeContract = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return contracts.find((contract) =>
      contract.status === 'active' || (contract.fromDate <= today && contract.toDate >= today)
    ) || null;
  }, [contracts]);

  const contractHistory = useMemo(() => {
    if (employee?.type === 'contract' && activeContract) {
      return contracts.filter((c) => c.id !== activeContract.id);
    }
    return contracts;
  }, [contracts, employee, activeContract]);

  const loadEmployee = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [employeeRes, contractsRes, hodsRes] = await Promise.all([
        getEmployee(id),
        listEmployeeContracts(id),
        getHodStaff(),
      ]);
      setEmployee(employeeRes);
      setContracts(contractsRes);
      setHodOptions(
        hodsRes.map((hod) => ({
          value: hod.id,
          label: `${hod.firstName} ${hod.lastName} (${hod.department || 'No Department'})`,
          department: hod.department || '',
          email: hod.email || '',
          employeeId: hod.employeeId || '',
          position: hod.position || '',
        }))
      );
      setEditData((prev) => ({
        ...prev,
        type: employeeRes.type || 'other',
        hodId: employeeRes.hodId || '',
      }));
      setError('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError('Employee not found.');
      } else {
        setError('Failed to load employee details.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployee();
  }, [id]);

  const handleSave = async () => {
    if (!employee) return;

    if (editData.type === 'contract') {
      if (!editData.contractNumber || !editData.fromDate || !editData.toDate) {
        await Swal.fire({
          icon: 'warning',
          title: 'Missing Contract Fields',
          text: 'Contract number, from date and to date are required for contract employees.',
        });
        return;
      }
    }

    if (employee.role === 'employee' && !editData.hodId) {
      await Swal.fire({
        icon: 'warning',
        title: 'Missing HOD',
        text: 'Employees must be assigned to an existing HOD.',
      });
      return;
    }

    try {
      setSaving(true);
      const payload = {
        type: editData.type,
      };

      if (employee.role === 'employee') {
        payload.hodId = editData.hodId;
      }

      if (editData.type === 'contract') {
        payload.contractNumber = editData.contractNumber;
        payload.fromDate = editData.fromDate;
        payload.toDate = editData.toDate;
      }

      await updateEmployee(employee.id, payload);
      await Swal.fire({
        icon: 'success',
        title: 'Updated',
        text: 'Employee details updated successfully.',
      });
      setEditMode(false);
      setEditData((prev) => ({ ...prev, contractNumber: '', fromDate: '', toDate: '' }));
      await loadEmployee();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to update employee.';
      await Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: message,
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>
        <button className="btn btn-outline-secondary" onClick={() => navigate('/manage-employees')}>
          Back to Employees
        </button>
      </div>
    );
  }

  if (!employee) return null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
      <RoleSidebar activeKey="employee-records" />
      <div className="container py-4" style={{ flex: 1 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="text-success mb-0">Employee Details</h2>
        <div className="d-flex gap-2">
          <Link to={`/employees/${employee?.id}/contracts`} className="btn btn-outline-primary">
            View All Contracts
          </Link>
          <Link to="/manage-employees" className="btn btn-outline-secondary">
            Back to Employees
          </Link>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-header bg-success text-white">General Information</div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-6">
              <p><strong>Name:</strong> {employee.firstName} {employee.lastName}</p>
              <p><strong>Email:</strong> {employee.email}</p>
              <p><strong>Employee ID:</strong> {employee.employeeId}</p>
              <p><strong>Department:</strong> {employee.department}</p>
            </div>
            <div className="col-md-6">
              <p><strong>Position:</strong> {employee.position}</p>
              <p><strong>Type:</strong> {(employee.type || 'other').toUpperCase()}</p>
              <p><strong>Role:</strong> {(employee.role || 'employee').toUpperCase()}</p>
              {employee.role === 'hod' && (
                <p><strong>HOD of:</strong> {employee.department}</p>
              )}
              {employee.role === 'employee' && (
                <p>
                  <strong>Assigned HOD:</strong>{' '}
                  {employee.hod
                    ? `${employee.hod.firstName} ${employee.hod.lastName} (${employee.hod.department || 'No Department'})`
                    : 'No HOD assigned'}
                </p>
              )}
              <p><strong>Employment Type:</strong> {employee.employmentType || '-'}</p>
              <p><strong>Status:</strong> {employee.employmentStatus || '-'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-header bg-light d-flex justify-content-between align-items-center">
          <span>Employee Type & Contract Update</span>
          <button
            type="button"
            className="btn btn-sm btn-outline-success"
            onClick={() => setEditMode((prev) => !prev)}
          >
            {editMode ? 'Cancel' : 'Edit'}
          </button>
        </div>
        {editMode && (
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label">Type</label>
                <select
                  className="form-select"
                  value={editData.type}
                  onChange={(e) => setEditData((prev) => ({ ...prev, type: e.target.value }))}
                >
                  <option value="contract">Contract</option>
                  <option value="permanent">Permanent</option>
                  <option value="other">Other</option>
                </select>
              </div>
              {employee.role === 'employee' && (
                <div className="col-md-8">
                  <label className="form-label">Assigned HOD</label>
                  <Select
                    classNamePrefix="react-select"
                    options={hodOptions}
                    value={selectedHodOption}
                    onChange={(selectedOption) => setEditData((prev) => ({
                      ...prev,
                      hodId: selectedOption?.value || '',
                    }))}
                    placeholder="Select assigned HOD"
                    isClearable
                  />
                  {hodOptions.length === 0 && (
                    <small className="form-text text-danger">
                      No HOD exists yet.
                    </small>
                  )}
                </div>
              )}
              {editData.type === 'contract' && (
                <>
                  <div className="col-md-4">
                    <label className="form-label">Contract Number</label>
                    <input
                      className="form-control"
                      value={editData.contractNumber}
                      onChange={(e) => setEditData((prev) => ({ ...prev, contractNumber: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">From Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={editData.fromDate}
                      onChange={(e) => setEditData((prev) => ({ ...prev, fromDate: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">To Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={editData.toDate}
                      onChange={(e) => setEditData((prev) => ({ ...prev, toDate: e.target.value }))}
                    />
                  </div>
                </>
              )}
            </div>
            <div className="mt-3">
              <button className="btn btn-success" disabled={saving} onClick={handleSave}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </div>

      {employee.type === 'contract' && activeContract && (
        <div className="card mb-4">
          <div className="card-header bg-warning-subtle">Active Contract</div>
          <div className="card-body">
            <p><strong>Contract Number:</strong> {activeContract.contractNumber}</p>
            <p><strong>From:</strong> {activeContract.fromDate}</p>
            <p><strong>To:</strong> {activeContract.toDate}</p>
            <p>
              <strong>Contract Status:</strong>{' '}
              {activeContract.expired
                ? 'Expired'
                : `Active (${activeContract.remainingDays ?? 'N/A'} day(s) remaining)`}
            </p>
            <Link to={`/contracts/${activeContract.id}`} className="btn btn-outline-primary btn-sm">
              View Contract Details
            </Link>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header bg-light">Contract History</div>
        <div className="card-body">
          {contractHistory.length === 0 ? (
            <p className="text-muted mb-0">No contracts available.</p>
          ) : (
            <div className="list-group">
              {contractHistory.map((contract) => (
                <Link
                  key={contract.id}
                  to={`/contracts/${contract.id}`}
                  className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                >
                  <span>
                    {contract.contractNumber} ({contract.fromDate} - {contract.toDate})
                  </span>
                  <span className="badge text-bg-secondary">{contract.status || 'active'}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default EmployeeDetails;
