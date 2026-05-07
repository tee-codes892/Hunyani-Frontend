import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { ApiError } from './api/client';
import { forgotPasswordApi, getSignInMethods, provisionEmployeeAuth } from './api/auth';
import { getEmployeeByEmail, updateEmployee } from './api/employees';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #f0f4f8;
`;

const Card = styled.div`
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 500px;
  text-align: center;
`;

const Title = styled.h1`
  color: #4caf50;
  margin-bottom: 1rem;
`;

const Subtitle = styled.p`
  color: #666;
  margin-bottom: 2rem;
`;

const Button = styled.button`
  background-color: #4caf50;
  color: white;
  padding: 12px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  margin-top: 20px;
  
  &:hover {
    background-color: #388e3c;
  }
  
  &:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
`;

const BackButton = styled.button`
  background: none;
  border: none;
  color: #4caf50;
  text-decoration: underline;
  cursor: pointer;
  margin-top: 15px;
`;

const Message = styled.div`
  padding: 10px;
  margin: 15px 0;
  border-radius: 4px;
  background-color: ${props => props.success ? '#e8f5e9' : '#ffebee'};
  color: ${props => props.success ? '#388e3c' : '#d32f2f'};
  border: 1px solid ${props => props.success ? '#c8e6c9' : '#ffcdd2'};
`;

const EmailDisplay = styled.div`
  font-weight: bold;
  background-color: #f5f5f5;
  padding: 10px;
  border-radius: 4px;
  margin: 10px 0;
  word-break: break-all;
`;

const InfoCard = styled.div`
  background-color: #e3f2fd;
  border: 1px solid #90caf9;
  border-radius: 4px;
  padding: 15px;
  margin: 15px 0;
  text-align: left;
`;

const StepNumber = styled.span`
  display: inline-block;
  width: 24px;
  height: 24px;
  background-color: #4caf50;
  color: white;
  border-radius: 50%;
  text-align: center;
  margin-right: 8px;
  font-weight: bold;
`;

const SetEmployeePassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [isValidEmployee, setIsValidEmployee] = useState(false);
  const [employeeData, setEmployeeData] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [userExists, setUserExists] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  
  // Get email from location state or empty string if not available
  const email = location.state?.email || '';
  
  useEffect(() => {
    // Verify if the provided email belongs to a valid employee
    const verifyEmployee = async () => {
      if (!email) {
        setInitialLoading(false);
        return;
      }
      
      try {
        const emp = await getEmployeeByEmail(email);
        const data = { ...emp, docId: emp.id };
        setIsValidEmployee(true);
        setEmployeeData(data);

        const { hasPasswordProvider } = await getSignInMethods(email);
        if (hasPasswordProvider) {
          setUserExists(true);
          if (data.passwordSet) {
            navigate('/login', {
              state: { message: 'Your password has already been set. Please login with your credentials.' },
            });
            return;
          }
        } else {
          setUserExists(false);
        }

        setMessage(
          `Welcome ${data.firstName} ${data.lastName}. Please set up your password to access your employee portal.`
        );
        setSuccess(true);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          setMessage('This email is not associated with an employee account. Please contact HR for assistance.');
        } else {
          console.error('Error verifying employee:', error);
          setMessage('An error occurred while verifying your email. Please try again or contact support.');
        }
        setSuccess(false);
      } finally {
        setInitialLoading(false);
      }
    };
    
    verifyEmployee();
  }, [email, navigate]);
  
  const updateEmployeePasswordStatus = async () => {
    if (!employeeData?.docId) return;
    try {
      await updateEmployee(employeeData.docId, {
        passwordSet: true,
        passwordSetAt: new Date().toISOString(),
      });
      return true;
    } catch (error) {
      console.error('Error updating employee password status:', error);
      return false;
    }
  };

  const createUserAccount = async () => {
    if (!email || !employeeData) return false;
    try {
      await provisionEmployeeAuth(employeeData);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_IN_USE') {
        return true;
      }
      console.error('Error creating user account:', error);
      return false;
    }
  };
  
  const handleSendResetLink = async () => {
    if (!email) {
      setMessage('No email address provided. Please go back and try again.');
      setSuccess(false);
      return;
    }
    
    setLoading(true);
    
    try {
      let accountReady = userExists;
      
      // If user doesn't exist in Firebase Auth, create account first
      if (!accountReady) {
        accountReady = await createUserAccount();
      }
      
      if (accountReady) {
        await forgotPasswordApi(email.trim().toLowerCase());
        
        // Update employee record to track password reset
        await updateEmployeePasswordStatus();
        
        setSuccess(true);
        setResetSent(true);
        setMessage(`Password reset link has been sent to ${email}. Please check your email inbox (including spam/junk folders) and follow the instructions to set your password.`);
        console.log('Password reset email sent successfully');
      } else {
        setSuccess(false);
        setMessage('Failed to prepare your account. Please contact support.');
      }
    } catch (error) {
      setSuccess(false);
      let errorMessage = 'Error sending password reset link';
      if (error instanceof ApiError) {
        if (error.code === 'TOO_MANY_REQUESTS') {
          errorMessage = 'Too many requests. Please try again later.';
        } else {
          errorMessage += `: ${error.message}`;
        }
      } else {
        errorMessage += `: ${error.message}`;
      }
      setMessage(errorMessage);
      console.error('Error sending password reset:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleGoBack = () => {
    navigate('/login');
  };

  const handleDone = () => {
    navigate('/login', { state: { message: 'Your password has been set. Please login with your new password.' } });
  };

  if (initialLoading) {
    return (
      <Container>
        <Card>
          <Title>Verifying Account</Title>
          <p>Please wait while we verify your information...</p>
        </Card>
      </Container>
    );
  }
  
  return (
    <Container>
      <Card>
        <Title>Set Your Password</Title>
        
        {isValidEmployee && employeeData ? (
          <>
            {!resetSent ? (
              <>
                <Subtitle>
                  Welcome to the Hunyani Employee Portal. You need to set up a password for your account.
                  Click the button below to receive a password reset link via email.
                </Subtitle>
                
                <EmailDisplay>
                  Email: {email}
                </EmailDisplay>
                
                {message && (
                  <Message success={success}>
                    {message}
                  </Message>
                )}
                
                <Button 
                  onClick={handleSendResetLink} 
                  disabled={loading || !email}
                >
                  {loading ? 'Sending...' : userExists ? 'Send Password Reset Link' : 'Create Account & Send Link'}
                </Button>
              </>
            ) : (
              <>
                <Message success={true}>
                  {message}
                </Message>
                
                <InfoCard>
                  <h4>Next Steps:</h4>
                  <p><StepNumber>1</StepNumber> Check your email inbox (and spam/junk folders)</p>
                  <p><StepNumber>2</StepNumber> Open the password reset email from your inbox</p>
                  <p><StepNumber>3</StepNumber> Click on the link and create your new password</p>
                  <p><StepNumber>4</StepNumber> Return here and click "Done" below after setting your password</p>
                </InfoCard>
                
                <Button onClick={handleDone}>
                  Done - Return to Login
                </Button>
              </>
            )}
          </>
        ) : (
          <Message success={false}>
            {message || 'Invalid request. Please contact HR for assistance.'}
          </Message>
        )}
        
        <div>
          <BackButton onClick={handleGoBack}>
            Back to Login
          </BackButton>
        </div>
      </Card>
    </Container>
  );
};

export default SetEmployeePassword; 