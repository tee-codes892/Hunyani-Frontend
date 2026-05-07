import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { getQuiz } from './api/quizzes';
import { createQuizResult } from './api/quizResults';
import styled, { keyframes } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

const slideIn = keyframes`
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
`;

const QuizContainer = styled.div`
  max-width: 800px;
  margin: 40px auto;
  padding: 20px;
  animation: ${fadeIn} 0.5s ease-out;
`;

const QuizHeader = styled.div`
  text-align: center;
  margin-bottom: 30px;
`;

const QuizTitle = styled.h1`
  color: #4caf50;
  margin-bottom: 10px;
  animation: ${slideIn} 0.5s ease-out;
`;

const QuizDescription = styled.p`
  color: #666;
  font-size: 1.1rem;
  animation: ${slideIn} 0.5s ease-out;
  animation-delay: 0.1s;
  opacity: 0;
  animation-fill-mode: forwards;
`;

const ProgressBar = styled.div`
  width: 100%;
  height: 8px;
  background-color: #e0e0e0;
  border-radius: 4px;
  margin: 20px 0;
  overflow: hidden;
`;

const ProgressFill = styled.div`
  width: ${props => props.progress}%;
  height: 100%;
  background-color: #4caf50;
  transition: width 0.3s ease;
`;

const QuestionCard = styled(motion.div)`
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  padding: 30px;
  margin-bottom: 20px;
`;

const QuestionText = styled.h2`
  color: #333;
  font-size: 1.5rem;
  margin-bottom: 20px;
`;

const OptionsContainer = styled.div`
  display: grid;
  gap: 15px;
`;

const OptionButton = styled.button`
  width: 100%;
  padding: 15px 20px;
  border: 2px solid ${props => props.selected ? '#4caf50' : '#e0e0e0'};
  border-radius: 8px;
  background: ${props => props.selected ? '#e8f5e9' : 'white'};
  color: ${props => props.selected ? '#4caf50' : '#333'};
  font-size: 1.1rem;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: ${props => props.selected ? '#e8f5e9' : '#f5f5f5'};
    border-color: ${props => props.selected ? '#4caf50' : '#4caf50'};
  }
`;

const NavigationButtons = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: 30px;
`;

const NavButton = styled.button`
  padding: 12px 25px;
  border: none;
  border-radius: 6px;
  font-size: 1.1rem;
  cursor: pointer;
  transition: all 0.2s ease;
  
  ${props => props.primary ? `
    background-color: #4caf50;
    color: white;
    
    &:hover {
      background-color: #388e3c;
    }
  ` : `
    background-color: #e0e0e0;
    color: #333;
    
    &:hover {
      background-color: #d0d0d0;
    }
  `}
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ResultContainer = styled.div`
  text-align: center;
  animation: ${fadeIn} 0.5s ease-out;
`;

const Score = styled.div`
  font-size: 4rem;
  color: #4caf50;
  margin: 20px 0;
  font-weight: bold;
`;

const ResultMessage = styled.p`
  font-size: 1.2rem;
  color: #666;
  margin-bottom: 30px;
`;

const TimerContainer = styled.div`
  position: fixed;
  top: 20px;
  right: 20px;
  background: white;
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  z-index: 1000;
`;

const TimerText = styled.div`
  font-size: 1.5rem;
  color: ${props => props.isWarning ? '#ff5722' : '#4caf50'};
  font-weight: bold;
`;

const TakeQuiz = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [timerStarted, setTimerStarted] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const data = await getQuiz(quizId);
        if (data) {
          setQuiz(data);
          setTimeRemaining((data.timeLimit || 30) * 60);
          const initialAnswers = {};
          (data.questions || []).forEach((_, index) => {
            initialAnswers[index] = null;
          });
          setAnswers(initialAnswers);
          setTimerStarted(true);
        } else {
          navigate('/view-quiz');
        }
      } catch (error) {
        console.error('Error fetching quiz:', error);
        navigate('/view-quiz');
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [quizId, navigate]);

  // Timer effect
  useEffect(() => {
    let timer;
    if (timerStarted && timeRemaining > 0 && !showResults) {
      timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [timerStarted, timeRemaining, showResults]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (questionIndex, optionIndex) => {
    setAnswers(prev => ({
      ...prev,
      [questionIndex]: optionIndex
    }));
  };

  const calculateScore = () => {
    let correct = 0;
    quiz.questions.forEach((question, index) => {
      const ca = question.correctAnswer ?? question.correct_answer;
      if (answers[index] === ca) {
        correct++;
      }
    });
    return (correct / quiz.questions.length) * 100;
  };

  const handleSubmit = async () => {
    const finalScore = calculateScore();
    setScore(finalScore);
    setShowResults(true);

    try {
      if (currentUser) {
        await createQuizResult({
          quizId,
          quizTitle: quiz.title,
          userId: currentUser.uid,
          userEmail: currentUser.email,
          score: finalScore,
          answers,
          completedAt: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Error saving quiz results:', error);
    }
  };

  if (loading) {
    return (
      <QuizContainer>
        <div className="text-center">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </QuizContainer>
    );
  }

  if (showResults) {
    return (
      <QuizContainer>
        <ResultContainer>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <QuizTitle>Quiz Complete!</QuizTitle>
            <Score>{Math.round(score)}%</Score>
            <ResultMessage>
              {score >= 70 ? 'Excellent work! 🎉' : 
               score >= 50 ? 'Good effort! Keep practicing! 👍' : 
               'Keep studying and try again! 💪'}
            </ResultMessage>
            <NavButton primary onClick={() => navigate('/view-quiz')}>
              Back to Quizzes
            </NavButton>
          </motion.div>
        </ResultContainer>
      </QuizContainer>
    );
  }

  return (
    <QuizContainer>
      {timeRemaining !== null && (
        <TimerContainer>
          <TimerText isWarning={timeRemaining <= 60}>
            Time Remaining: {formatTime(timeRemaining)}
          </TimerText>
        </TimerContainer>
      )}

      <QuizHeader>
        <QuizTitle>{quiz.title}</QuizTitle>
        <QuizDescription>{quiz.description}</QuizDescription>
      </QuizHeader>

      <ProgressBar>
        <ProgressFill progress={(currentQuestion + 1) / quiz.questions.length * 100} />
      </ProgressBar>

      <AnimatePresence mode="wait">
        <QuestionCard
          key={currentQuestion}
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -20, opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <QuestionText>
            Question {currentQuestion + 1} of {quiz.questions.length}
          </QuestionText>
          <QuestionText>{quiz.questions[currentQuestion].questionText}</QuestionText>
          
          <OptionsContainer>
            {quiz.questions[currentQuestion].options.map((option, index) => (
              <OptionButton
                key={index}
                selected={answers[currentQuestion] === index}
                onClick={() => handleAnswerSelect(currentQuestion, index)}
              >
                {option}
              </OptionButton>
            ))}
          </OptionsContainer>

          <NavigationButtons>
            <NavButton
              onClick={() => setCurrentQuestion(prev => prev - 1)}
              disabled={currentQuestion === 0}
            >
              Previous
            </NavButton>
            
            {currentQuestion === quiz.questions.length - 1 ? (
              <NavButton
                primary
                onClick={handleSubmit}
                disabled={Object.values(answers).some(answer => answer === null)}
              >
                Submit Quiz
              </NavButton>
            ) : (
              <NavButton
                primary
                onClick={() => setCurrentQuestion(prev => prev + 1)}
                disabled={answers[currentQuestion] === null}
              >
                Next
              </NavButton>
            )}
          </NavigationButtons>
        </QuestionCard>
      </AnimatePresence>
    </QuizContainer>
  );
};

export default TakeQuiz; 