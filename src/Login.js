import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import styled, { createGlobalStyle } from 'styled-components';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useAuth } from './AuthContext';
import { ApiError } from './api/client';
import {
  loginApi,
  forgotPasswordApi,
  logoutApi,
  resetPasswordWithCodeApi,
  startFirstLoginApi,
} from './api/auth';
import { updateEmployee } from './api/employees';
import { setFirstLogin, setFirstLoginEmail } from './api/token';

/** Global name so raindrops use one animation + inline styles (avoids 200+ styled classes & invalid DOM props). */
const RainKeyframes = createGlobalStyle`
  @keyframes hunyani-rain-fall {
    0% {
      transform: translateY(-100px);
      opacity: 0;
    }
    50% {
      opacity: 0.8;
    }
    100% {
      transform: translateY(calc(100vh + 100px));
      opacity: 0;
    }
  }
`;

const AnimatedBackground = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  z-index: 0;
`;

const LoginContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4f8 0%, #e0e8f0 100%);
  position: relative;
  overflow: hidden;
`;

const LoginForm = styled.form`
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  width: 100%;
  max-width: 400px;
  position: relative;
  z-index: 1;
  backdrop-filter: blur(5px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2);
  }
`;

const Title = styled.h1`
  color: #4caf50;
  text-align: center;
  margin-bottom: 1.5rem;
  font-weight: 600;
  position: relative;
  
  &:after {
    content: '';
    display: block;
    width: 50px;
    height: 3px;
    background: #4caf50;
    margin: 10px auto 0;
    border-radius: 3px;
  }
`;

const FormGroup = styled.div`
  margin-bottom: 15px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  transition: color 0.2s ease;
`;

const Input = styled.input`
  width: 100%;
  padding: 12px;
  display: inline-block;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
  transition: border 0.3s ease, box-shadow 0.3s ease;
  
  &:focus {
    border-color: #4caf50;
    box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.2);
    outline: none;
  }
`;

const PasswordInputWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

const PasswordToggleIcon = styled.div`
  position: absolute;
  right: 12px;
  cursor: pointer;
  color: #666;
  display: flex;
  align-items: center;
  
  &:hover {
    color: #333;
  }
`;

const Button = styled.button`
  width: 100%;
  background-color: #4caf50;
  color: white;
  padding: 14px 20px;
  margin: 20px 0 10px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s ease, transform 0.2s ease;
  
  &:hover {
    background-color: #388e3c;
    transform: translateY(-2px);
  }
  
  &:active {
    transform: translateY(0);
  }
  
  &:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
    transform: none;
  }
`;

const ErrorMessage = styled.p`
  color: #e53935;
  text-align: center;
  background-color: rgba(229, 57, 53, 0.1);
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 15px;
`;

const ForgotPasswordLink = styled.button`
  background: none;
  border: none;
  color: #4caf50;
  text-decoration: underline;
  cursor: pointer;
  display: block;
  margin: 5px 0;
  padding: 0;
  font-size: 14px;
  text-align: right;
  transition: color 0.3s ease;
  
  &:hover {
    color: #388e3c;
  }
  
  &:disabled {
    color: #aaa;
    cursor: wait;
  }
`;

const LoginSuccessMessage = styled.div`
  color: #388e3c;
  background-color: #e8f5e9;
  border: 1px solid #c8e6c9;
  border-radius: 4px;
  padding: 10px;
  margin-bottom: 15px;
  text-align: center;
`;

const RainBackground = () => {
  const raindrops = Array.from({ length: 50 }, (_, i) => {
    const duration = `${Math.random() * 2 + 1}s`;
    const delay = `${Math.random() * 5}s`;
    return {
      id: i,
      style: {
        position: 'absolute',
        borderRadius: '50px',
        zIndex: 0,
        width: `${Math.random() * 2 + 1}px`,
        height: `${Math.random() * 15 + 10}px`,
        top: `${Math.random() * -100}px`,
        left: `${Math.random() * 100}%`,
        background: `rgba(76, 175, 80, ${Math.random() * 0.3 + 0.1})`,
        animation: `hunyani-rain-fall ${duration} linear infinite`,
        animationDelay: delay,
      },
    };
  });

  return (
    <>
      <RainKeyframes />
      <AnimatedBackground>
        {raindrops.map((drop) => (
          <div key={drop.id} style={drop.style} />
        ))}
      </AnimatedBackground>
    </>
  );
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setCurrentUser, currentUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [showResetCodeForm, setShowResetCodeForm] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Check for messages passed from other components
  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);

      // Clear the location state
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  // If already authenticated, redirect away from the login page.
  // This prevents a logged-in user's screen being accessible via the back button.
  // Must be AFTER all hooks (Rules of Hooks).
  if (currentUser) {
    const role = (currentUser.role || '').toLowerCase();
    return <Navigate to={role === 'hr' ? '/dashboard' : '/employee-dashboard'} replace />;
  }

  /**
   * Laravel API: employee lookup (GET /employees/by-email) requires auth — do not call before login.
   * POST /auth/login returns token + user + employee; branch on that after a successful login.
   */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      return setError('Please enter email and password');
    }

    try {
      setError('');
      setSuccessMessage('');
      setLoading(true);

      const formattedEmail = email.trim().toLowerCase();

      // First-login flow: ask backend if this account must verify OTP before password login.
      try {
        const firstLoginRes = await startFirstLoginApi(formattedEmail);
        if (firstLoginRes?.firstLogin) {
          setFirstLogin(true);
          setFirstLoginEmail(formattedEmail);
          navigate('/verify-code', {
            state: {
              email: formattedEmail,
              verificationToken: firstLoginRes.verificationToken || '',
              otpPreview: firstLoginRes.otpPreview || '',
              message:
                firstLoginRes.message ||
                'A verification code has been sent to your email. Enter it to continue.',
            },
          });
          return;
        }
      } catch (firstLoginErr) {
        // If backend has not enabled first-login endpoints yet, continue normal login.
        if (!(firstLoginErr instanceof ApiError && firstLoginErr.status === 404)) {
          console.error('First-login pre-check failed:', firstLoginErr);
        }
      }

      let user;
      let employee;
      try {
        const res = await loginApi({ email: formattedEmail, password });
        user = res.user;
        employee = res.employee;
        setFirstLogin(false);
        setFirstLoginEmail('');
        if (user) {
          if (employee) user.role = employee.role;
          setCurrentUser(user);
        }
      } catch (loginErr) {
        if (loginErr instanceof ApiError) {
          if (
            loginErr.status === 401 ||
            loginErr.status === 422 ||
            loginErr.code === 'INVALID_CREDENTIALS'
          ) {
            setError(
              'Incorrect password. If this is your first login, use the temporary password "password" to trigger OTP verification.'
            );
          } else if (loginErr.code === 'USER_NOT_FOUND' || loginErr.status === 404) {
            setError('No account found for this email. Contact HR or use Register if you are new.');
          } else {
            setError(loginErr.message || 'Login failed. Please try again.');
          }
        } else {
          setError('Login failed. Please try again.');
        }
        return;
      }

      if (!employee) {
        navigate('/dashboard');
        return;
      }

      const role = (employee.role || '').toLowerCase();
      const { firstName, lastName } = employee;

      if (!firstName || !lastName || !employee.role) {
        setError('Your employee record is incomplete. Please contact HR.');
        await logoutApi();
        setCurrentUser(null);
        return;
      }

      const employeeNav = {
        id: employee.id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        department: employee.department,
        position: employee.position,
      };

      if (role !== 'hr') {
        setSuccessMessage(`Welcome back, ${firstName} ${lastName}!`);

        if (employee.hasChangedPassword === false && (password === '000000' || password === 'password')) {
          try {
            await updateEmployee(employee.id, { lastLoginAt: new Date().toISOString() });
          } catch (err) {
            console.error('Error updating login timestamp:', err);
          }
          navigate('/change-password', { state: { employeeData: employeeNav } });
          return;
        }

        try {
          await updateEmployee(employee.id, {
            lastLoginAt: new Date().toISOString(),
            ...(password !== '000000' && password !== 'password' && employee.hasChangedPassword === false
              ? {
                hasChangedPassword: true,
                passwordChangedAt: new Date().toISOString(),
              }
              : {}),
          });
        } catch (updateError) {
          console.error('Error updating login status:', updateError);
        }

        if (employee.needsPasswordReset) {
          try {
            await updateEmployee(employee.id, {
              needsPasswordReset: false,
              lastLoginAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error('Error clearing reset flag:', err);
          }
        }

        navigate('/employee-dashboard', { state: { employeeData: employeeNav } });
        return;
      }

      try {
        await updateEmployee(employee.id, { lastLoginAt: new Date().toISOString() });
      } catch (err) {
        console.error('Error updating login timestamp:', err);
      }
      navigate('/dashboard');
    } catch (error) {
      console.error(error);
      setError(error.message || 'Failed to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      return setError('Please enter your email address');
    }

    try {
      setError('');
      setSuccessMessage('');
      setResetLoading(true);
      const formattedEmail = email.trim().toLowerCase();
      await forgotPasswordApi(formattedEmail);
      setSuccessMessage(
        `If an account exists for ${email}, a 6-digit reset code has been sent.`
      );
      setShowResetCodeForm(true);
    } catch (error) {
      console.error('Error sending password reset:', error);
      setError(error.message || 'Failed to send password reset request.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetWithCode = async () => {
    if (!email) {
      return setError('Please enter your email address.');
    }
    if (!resetCode) {
      return setError('Please enter the reset code sent to your email.');
    }
    if (!newPassword || !confirmNewPassword) {
      return setError('Please enter and confirm your new password.');
    }
    if (newPassword !== confirmNewPassword) {
      return setError('New password and confirm password do not match.');
    }

    try {
      setError('');
      setSuccessMessage('');
      setResetLoading(true);

      await resetPasswordWithCodeApi({
        email: email.trim().toLowerCase(),
        code: resetCode.trim(),
        password: newPassword,
        passwordConfirmation: confirmNewPassword,
      });

      setSuccessMessage('Password reset successful. You can now sign in with your new password.');
      setPassword('');
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowResetCodeForm(false);
    } catch (resetError) {
      console.error('Error resetting password with code:', resetError);
      if (resetError instanceof ApiError) {
        if (resetError.code === 'INVALID_RESET_CODE') {
          setError('The code is invalid or expired. Request a new code and try again.');
        } else {
          setError(resetError.message || 'Failed to reset password.');
        }
      } else {
        setError(resetError.message || 'Failed to reset password.');
      }
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <LoginContainer>
      <RainBackground />
      <LoginForm onSubmit={handleSubmit}>
        <Title>Hunyani Employee Portal</Title>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {successMessage && <LoginSuccessMessage>{successMessage}</LoginSuccessMessage>}

        <FormGroup>
          <Label>Email Address*</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </FormGroup>

        <FormGroup>
          <Label>Password*</Label>
          <PasswordInputWrapper>
            <Input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ paddingRight: '40px' }}
            />
            <PasswordToggleIcon onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
            </PasswordToggleIcon>
          </PasswordInputWrapper>
          <ForgotPasswordLink
            type="button"
            onClick={handleForgotPassword}
            disabled={resetLoading || loading}
          >
            {resetLoading ? 'Sending…' : 'Forgot password?'}
          </ForgotPasswordLink>
        </FormGroup>

        <Button type="submit" disabled={loading || resetLoading}>
          {loading ? 'Signing In...' : 'Sign In'}
        </Button>

        {showResetCodeForm && (
          <>
            <FormGroup>
              <Label>Reset Code*</Label>
              <Input
                type="text"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="Enter 6-digit code"
              />
            </FormGroup>
            <FormGroup>
              <Label>New Password*</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </FormGroup>
            <FormGroup>
              <Label>Confirm New Password*</Label>
              <Input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm new password"
              />
            </FormGroup>
            <Button
              type="button"
              onClick={handleResetWithCode}
              disabled={resetLoading || loading}
            >
              {resetLoading ? 'Resetting...' : 'Reset Password with Code'}
            </Button>
          </>
        )}
      </LoginForm>
    </LoginContainer>
  );
};

export default Login; 