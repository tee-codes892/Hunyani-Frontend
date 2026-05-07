import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const TestQuizRedirect = () => {
  const navigate = useNavigate();
  
  useEffect(() => {
    // Navigate to the SetQuiz component
    navigate('/set-quiz');
  }, [navigate]);
  
  return (
    <div className="container text-center py-5">
      <h2>Redirecting to Quiz Management...</h2>
      <p>If you are not redirected automatically, <button 
        className="btn btn-link p-0" 
        onClick={() => navigate('/set-quiz')}
      >click here</button>.</p>
    </div>
  );
};

export default TestQuizRedirect; 