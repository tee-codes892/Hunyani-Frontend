import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from './AuthContext';
import { changePasswordApi } from './api/auth';
import { getEmployeeByEmail } from './api/employees';
import { ApiError } from './api/client';

const Container = styled.div`
  max-width: 500px;
  margin: 40px auto;
  padding: 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
`;

const Title = styled.h2`
  color: #4caf50;
  text-align: center;
  margin-bottom: 20px;
`;

const FormGroup = styled.div`
  margin-bottom: 15px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
`;

const Input = styled.input`
  width: 100%;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 16px;
`;

const Button = styled.button`
  width: 100%;
  background-color: #4caf50;
  color: white;
  padding: 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  margin-top: 10px;
  
  &:hover {
    background-color: #388e3c;
  }
  
  &:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
`;

const ErrorMessage = styled.p`
  color: #d32f2f;
  text-align: center;
  background-color: #ffebee;
  padding: 10px;
  border-radius: 4px;
  border: 1px solid #ffcdd2;
`;

const SuccessMessage = styled.p`
  color: #388e3c;
  text-align: center;
  background-color: #e8f5e9;
  padding: 10px;
  border-radius: 4px;
  border: 1px solid #c8e6c9;
`;

const PasswordRequirements = styled.div`
  margin-top: 15px;
  padding: 10px;
  background-color: #f5f5f5;
  border-radius: 4px;
  font-size: 14px;
`;

const EmployeeChangePassword = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [isFirstTimeChange, setIsFirstTimeChange] = useState(false);
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  useEffect(() => {
    const checkPasswordChangeStatus = async () => {
      try {
        if (!currentUser?.email) {
          navigate('/login', { replace: true });
          return;
        }

        try {
          const emp = await getEmployeeByEmail(currentUser.email);
          if (!emp.hasChangedPassword) {
            setIsFirstTimeChange(true);
            setCurrentPassword('password');
          }
        } catch (e) {
          console.error('Error loading employee:', e);
        }
      } catch (error) {
        console.error('Error checking password status:', error);
      }
    };

    checkPasswordChangeStatus();
  }, [currentUser, navigate]);

  const validatePassword = (password) => {
    return password.length >= 6;
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    // Clear previous messages
    setError('');
    setSuccess('');

    // Validate inputs
    if (!currentPassword || !newPassword || !confirmPassword) {
      return setError('All fields are required.');
    }

    if (newPassword !== confirmPassword) {
      return setError('New passwords do not match.');
    }

    if (!validatePassword(newPassword)) {
      return setError('New password must be at least 6 characters long.');
    }

    if (currentPassword === newPassword) {
      return setError('New password must be different from current password.');
    }

    setLoading(true);

    try {
      if (!currentUser?.email) {
        setError('You must be logged in to change your password.');
        setLoading(false);
        return;
      }

      await changePasswordApi({
        currentPassword,
        newPassword,
        newPasswordConfirmation: confirmPassword,
      });

      setSuccess('Password changed successfully! Redirecting to dashboard...');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        navigate('/employee-dashboard');
      }, 2000);
    } catch (error) {
      console.error('Error changing password:', error);
      if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') {
        setError('Current password is incorrect.');
      } else {
        setError(error.message || 'Failed to change password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <Title>Change Your Password</Title>

      {isFirstTimeChange && (
        <SuccessMessage>
          You need to change your default password before continuing.
        </SuccessMessage>
      )}

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {success && <SuccessMessage>{success}</SuccessMessage>}

      <form onSubmit={handleChangePassword}>
        <FormGroup>
          <Label>{isFirstTimeChange ? 'Default Password' : 'Current Password'}</Label>
          <Input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder={isFirstTimeChange ? "Enter default password (password)" : "Enter your current password"}
            readOnly={isFirstTimeChange}
          />
          {isFirstTimeChange && (
            <small style={{ color: '#666', display: 'block', marginTop: '5px' }}>
              The default password is "password"
            </small>
          )}
        </FormGroup>

        <FormGroup>
          <Label>New Password</Label>
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
          />
        </FormGroup>

        <FormGroup>
          <Label>Confirm New Password</Label>
          <Input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
          />
        </FormGroup>

        <PasswordRequirements>
          <strong>Password Requirements:</strong>
          <ul>
            <li>At least 6 characters long</li>
            <li>Different from your current password</li>
          </ul>
        </PasswordRequirements>

        <Button type="submit" disabled={loading}>
          {loading ? 'Changing Password...' : 'Change Password'}
        </Button>
      </form>
    </Container>
  );
};

export default EmployeeChangePassword; 