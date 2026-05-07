import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from './AuthContext';
import { ApiError } from './api/client';
import { getFirstLoginEmail, setFirstLoginEmail, setFirstLogin } from './api/token';
import {
  setFirstLoginPasswordApi,
  startFirstLoginApi,
  verifyFirstLoginCodeApi,
} from './api/auth';

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f4f8;
  padding: 24px;
`;

const Card = styled.div`
  width: 100%;
  max-width: 500px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  padding: 24px;
`;

const Title = styled.h1`
  margin: 0 0 10px;
  color: #4caf50;
  text-align: center;
  font-size: 26px;
`;

const SubTitle = styled.p`
  margin: 0 0 20px;
  text-align: center;
  color: #666;
`;

const Group = styled.div`
  margin-bottom: 14px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
`;

const Input = styled.input`
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 15px;
`;

const Button = styled.button`
  width: 100%;
  margin-top: 8px;
  padding: 12px;
  border: none;
  border-radius: 4px;
  background: #4caf50;
  color: #fff;
  font-size: 15px;
  cursor: pointer;

  &:hover {
    background: #388e3c;
  }

  &:disabled {
    background: #bdbdbd;
    cursor: not-allowed;
  }
`;

const SecondaryButton = styled.button`
  width: 100%;
  margin-top: 8px;
  padding: 11px;
  border-radius: 4px;
  border: 1px solid #4caf50;
  color: #2e7d32;
  background: #fff;
  cursor: pointer;
`;

const Message = styled.div`
  margin-bottom: 14px;
  border-radius: 4px;
  padding: 10px;
  border: 1px solid ${(p) => (p.error ? '#ffcdd2' : '#c8e6c9')};
  background: ${(p) => (p.error ? '#ffebee' : '#e8f5e9')};
  color: ${(p) => (p.error ? '#d32f2f' : '#2e7d32')};
`;

const MaskedEmail = styled.div`
  font-weight: 600;
  background: #f7f7f7;
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 14px;
  word-break: break-word;
`;

const FirstLoginFlow = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setCurrentUser } = useAuth();

  const email = (location.state?.email || getFirstLoginEmail() || '').trim().toLowerCase();
  const [step, setStep] = useState(location.pathname === '/set-password' ? 'set-password' : 'verify-code');
  const [code, setCode] = useState('');
  const [verificationToken, setVerificationToken] = useState(location.state?.verificationToken || '');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(location.state?.message || '');
  const [error, setError] = useState('');
  const [otpPreview, setOtpPreview] = useState(location.state?.otpPreview || '');

  const moveToRoleDashboard = (employee) => {
    const role = (employee?.role || '').toLowerCase();
    const employeeNav = employee
      ? {
        id: employee.id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        department: employee.department,
        position: employee.position,
      }
      : null;

    if (role === 'hr') {
      navigate('/dashboard');
      return;
    }
    navigate('/employee-dashboard', { state: employeeNav ? { employeeData: employeeNav } : undefined });
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Missing email context. Please restart from login.');
      return;
    }
    if (!code.trim()) {
      setError('Enter the verification code sent to your email.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('');
      const res = await verifyFirstLoginCodeApi({
        email,
        code: code.trim(),
      });

      if (res?.verificationToken) {
        setVerificationToken(res.verificationToken);
      }
      setStep('set-password');
      setMessage('Code verified. Set your new password now.');
      navigate('/set-password', {
        replace: true,
        state: {
          email,
          verificationToken: res?.verificationToken || verificationToken || '',
          message: 'Code verified. Set your new password now.',
        },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Invalid or expired code. Request a new one.');
      } else {
        setError('Unable to verify code. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email) {
      setError('Missing email context. Please restart from login.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      setMessage('');
      const res = await startFirstLoginApi(email, true);
      if (res?.otpPreview) {
        setOtpPreview(res.otpPreview);
      }
      setMessage(res?.message || 'A new verification code has been sent to your email.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Unable to resend code.');
      } else {
        setError('Unable to resend code.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    if (!password || !passwordConfirmation) {
      setError('Please enter and confirm your new password.');
      return;
    }
    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('');

      const res = await setFirstLoginPasswordApi({
        email,
        code: code.trim() || undefined,
        password,
        passwordConfirmation,
        verificationToken: verificationToken || undefined,
      });

      setFirstLogin(false);
      setFirstLoginEmail('');
      if (res?.user) {
        setCurrentUser(res.user);
      }
      setMessage('Password set successfully. Redirecting...');
      moveToRoleDashboard(res?.employee);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Failed to set password.');
      } else {
        setError('Failed to set password.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!email) {
    return (
      <Container>
        <Card>
          <Title>First-Time Login</Title>
          <Message error>Missing email. Start again from the login screen.</Message>
          <SecondaryButton type="button" onClick={() => navigate('/login')}>
            Back to Login
          </SecondaryButton>
        </Card>
      </Container>
    );
  }

  return (
    <Container>
      <Card>
        <Title>First-Time Login</Title>
        <SubTitle>
          {step === 'verify-code'
            ? 'Enter the one-time code sent to your email.'
            : 'Create your new password to finish account setup.'}
        </SubTitle>
        <MaskedEmail>{email}</MaskedEmail>
        {error && <Message error>{error}</Message>}
        {message && <Message>{message}</Message>}
        {otpPreview && (
          <Message>
            Development OTP preview: <strong>{otpPreview}</strong>
          </Message>
        )}

        {step === 'verify-code' ? (
          <form onSubmit={handleVerifyCode}>
            <Group>
              <Label>Verification Code</Label>
              <Input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter OTP code"
              />
            </Group>
            <Button type="submit" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Code'}
            </Button>
            <SecondaryButton type="button" disabled={loading} onClick={handleResendCode}>
              Resend Code
            </SecondaryButton>
          </form>
        ) : (
          <form onSubmit={handleSetPassword}>
            <Group>
              <Label>New Password</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </Group>
            <Group>
              <Label>Confirm New Password</Label>
              <Input
                type="password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="Confirm password"
              />
            </Group>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Set New Password'}
            </Button>
          </form>
        )}

        <SecondaryButton type="button" disabled={loading} onClick={() => navigate('/login')}>
          Back to Login
        </SecondaryButton>
      </Card>
    </Container>
  );
};

export default FirstLoginFlow;
