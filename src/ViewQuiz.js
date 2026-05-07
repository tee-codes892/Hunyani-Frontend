import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { listQuizzes } from './api/quizzes';
import { listMyQuizResults } from './api/quizResults';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import RoleSidebar from './RoleSidebar';

const PageContainer = styled.div`
  display: flex;
  min-height: 100vh;
  background: #f5f5f5;
`;

const MainContainer = styled.div`
  flex: 1;
  padding: 20px;
`;

const Header = styled.header`
  background: #4caf50;
  color: white;
  padding: 20px;
  margin: -20px -20px 20px -20px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
`;

const HeaderContent = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const Title = styled.h1`
  margin: 0;
  font-size: 2rem;
`;

const BackButton = styled.button`
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  
  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
`;

const Content = styled.div`
  max-width: 1200px;
  margin: 0 auto;
`;

const QuizGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
  margin-top: 20px;
`;

const QuizCard = styled(motion.div)`
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  cursor: pointer;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  }
`;

const QuizHeader = styled.div`
  background: #4caf50;
  color: white;
  padding: 15px 20px;
`;

const QuizTitle = styled.h3`
  margin: 0;
  font-size: 1.2rem;
`;

const QuizContent = styled.div`
  padding: 20px;
`;

const QuizDescription = styled.p`
  color: #666;
  margin: 0 0 15px 0;
  font-size: 0.9rem;
`;

const QuizMeta = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #888;
  font-size: 0.9rem;
  border-top: 1px solid #eee;
  padding-top: 15px;
  margin-top: 15px;
`;

const NoQuizMessage = styled.div`
  text-align: center;
  padding: 40px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
`;

const LoadingSpinner = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
`;

const ViewQuiz = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userResults, setUserResults] = useState({});

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const quizzesData = await listQuizzes({ sort: 'title', direction: 'asc' });

        if (currentUser) {
          const mine = await listMyQuizResults();
          const userResultsData = {};
          mine.forEach((row) => {
            const qid = row.quizId || row.quiz_id;
            userResultsData[qid] = row.score;
          });
          setUserResults(userResultsData);
        }

        setQuizzes(quizzesData);
      } catch (error) {
        console.error('Error fetching quizzes:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchQuizzes();
  }, [currentUser]);

  const handleBack = () => {
    navigate('/employee-dashboard');
  };

  const handleQuizClick = (quizId) => {
    navigate(`/quiz/${quizId}`);
  };

  if (loading) {
    return (
      <PageContainer>
        <RoleSidebar activeKey="quiz" />
        <MainContainer>
        <Header>
          <HeaderContent>
            <Title>Available Quizzes</Title>
            <BackButton onClick={handleBack}>
              <i className="bi bi-arrow-left"></i>
              Back to Dashboard
            </BackButton>
          </HeaderContent>
        </Header>
        <Content>
          <LoadingSpinner>
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </LoadingSpinner>
        </Content>
        </MainContainer>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <RoleSidebar activeKey="quiz" />
      <MainContainer>
      <Header>
        <HeaderContent>
          <Title>Available Quizzes</Title>
          <BackButton onClick={handleBack}>
            <i className="bi bi-arrow-left"></i>
            Back to Dashboard
          </BackButton>
        </HeaderContent>
      </Header>

      <Content>
        {quizzes.length === 0 ? (
          <NoQuizMessage>
            <h3>No Quizzes Available</h3>
            <p>Check back later for new quizzes.</p>
          </NoQuizMessage>
        ) : (
          <QuizGrid>
            {quizzes.map(quiz => (
              <QuizCard
                key={quiz.id}
                onClick={() => handleQuizClick(quiz.id)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                whileHover={{ y: -5 }}
              >
                <QuizHeader>
                  <QuizTitle>{quiz.title}</QuizTitle>
                </QuizHeader>
                <QuizContent>
                  <QuizDescription>{quiz.description}</QuizDescription>
                  <QuizMeta>
                    <span>
                      <i className="bi bi-question-circle me-2"></i>
                      {quiz.questions?.length || 0} Questions
                    </span>
                    {userResults[quiz.id] !== undefined && (
                      <span>
                        <i className="bi bi-trophy me-2"></i>
                        Previous Score: {Math.round(userResults[quiz.id])}%
                      </span>
                    )}
                  </QuizMeta>
                </QuizContent>
              </QuizCard>
            ))}
          </QuizGrid>
        )}
      </Content>
      </MainContainer>
    </PageContainer>
  );
};

export default ViewQuiz; 