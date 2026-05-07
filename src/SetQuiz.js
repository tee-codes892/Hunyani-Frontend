import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listQuizzes, createQuiz, deleteQuiz, updateQuiz } from './api/quizzes';
import { listQuizResults } from './api/quizResults';
import Swal from 'sweetalert2';

const SetQuiz = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newQuiz, setNewQuiz] = useState({ 
    title: '', 
    description: '', 
    questions: [],
    timeLimit: 30 // default 30 minutes
  });
  const [currentQuestion, setCurrentQuestion] = useState({
    questionText: '',
    options: ['', '', '', ''],
    correctAnswer: 0
  });
  const [loading, setLoading] = useState(true);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [quizResults, setQuizResults] = useState({});
  const [showParticipants, setShowParticipants] = useState({});

  // Fetch quizzes and quiz results from Firestore
  useEffect(() => {
    const fetchQuizData = async () => {
      try {
        const quizList = await listQuizzes({ sort: 'title', direction: 'asc' });
        setQuizzes(quizList);

        const allResults = await listQuizResults();
        const resultsData = {};
        allResults.forEach((result) => {
          const qid = result.quizId || result.quiz_id;
          if (!resultsData[qid]) {
            resultsData[qid] = [];
          }
          let completedAt = result.completedAt || result.completed_at;
          if (completedAt?.toDate) completedAt = completedAt.toDate();
          else if (typeof completedAt === 'string') completedAt = new Date(completedAt);
          else completedAt = new Date();
          resultsData[qid].push({
            userEmail: result.userEmail || result.user_email,
            score: result.score,
            completedAt,
          });
        });
        
        setQuizResults(resultsData);
        
        // Initialize showParticipants state
        const participantsState = {};
        quizList.forEach(quiz => {
          participantsState[quiz.id] = false;
        });
        setShowParticipants(participantsState);
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching quiz data:', error);
        setLoading(false);
      }
    };

    fetchQuizData();
  }, []);

  const handleAddQuestion = () => {
    if (!currentQuestion.questionText || currentQuestion.options.some(opt => !opt)) {
      Swal.fire({
        icon: 'warning',
        title: 'Incomplete Question',
        text: 'Please fill in all question fields and options',
      });
      return;
    }
    
    setNewQuiz({
      ...newQuiz,
      questions: [...newQuiz.questions, currentQuestion]
    });
    
    setCurrentQuestion({
      questionText: '',
      options: ['', '', '', ''],
      correctAnswer: 0
    });
  };

  const handleOptionChange = (index, value) => {
    const updatedOptions = [...currentQuestion.options];
    updatedOptions[index] = value;
    setCurrentQuestion({
      ...currentQuestion,
      options: updatedOptions
    });
  };

  const handleCorrectAnswerChange = (index) => {
    setCurrentQuestion({
      ...currentQuestion,
      correctAnswer: index
    });
  };

  const handleAddQuiz = async (e) => {
    e.preventDefault();
    
    if (newQuiz.questions.length === 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'No Questions Added',
        text: 'Please add at least one question to the quiz',
      });
      return;
    }
    
    try {
      const created = await createQuiz(newQuiz);
      setQuizzes([...quizzes, { id: created.id, ...newQuiz }]);
      setNewQuiz({ title: '', description: '', questions: [], timeLimit: 30 });
      setShowForm(false);
    } catch (error) {
      console.error('Error adding quiz:', error);
      await Swal.fire({
        icon: 'error',
        title: 'Create Quiz Failed',
        text: 'Failed to add quiz. Please try again.',
      });
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete Quiz?',
      text: 'Are you sure you want to delete this quiz?',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    });
    if (result.isConfirmed) {
      try {
        await deleteQuiz(quizId);
        setQuizzes(quizzes.filter(quiz => quiz.id !== quizId));
      } catch (error) {
        console.error('Error deleting quiz:', error);
        await Swal.fire({
          icon: 'error',
          title: 'Delete Quiz Failed',
          text: 'Failed to delete quiz. Please try again.',
        });
      }
    }
  };

  const handleEditQuiz = (quiz) => {
    setEditingQuiz(quiz);
    setNewQuiz({
      title: quiz.title,
      description: quiz.description,
      questions: quiz.questions,
      timeLimit: quiz.timeLimit
    });
    setShowForm(true);
  };

  const handleUpdateQuiz = async (e) => {
    e.preventDefault();
    
    if (newQuiz.questions.length === 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'No Questions Added',
        text: 'Please add at least one question to the quiz',
      });
      return;
    }
    
    try {
      await updateQuiz(editingQuiz.id, newQuiz);
      setQuizzes(quizzes.map(quiz => 
        quiz.id === editingQuiz.id ? { id: quiz.id, ...newQuiz } : quiz
      ));
      setNewQuiz({ title: '', description: '', questions: [], timeLimit: 30 });
      setEditingQuiz(null);
      setShowForm(false);
    } catch (error) {
      console.error('Error updating quiz:', error);
      await Swal.fire({
        icon: 'error',
        title: 'Update Quiz Failed',
        text: 'Failed to update quiz. Please try again.',
      });
    }
  };

  const toggleParticipants = (quizId) => {
    setShowParticipants(prev => ({
      ...prev,
      [quizId]: !prev[quizId]
    }));
  };

  return (
    <>
      {/* Header */}
      <header className="bg-success text-white py-4 position-relative">
        <div className="container d-flex justify-content-between align-items-center">
          <h1 className="mb-0">Quiz Management</h1>
          <div className="d-flex align-items-center">
            <Link to="/dashboard" className="btn btn-success" style={{ backgroundColor: '#388e3c' }}>
              Back to Dashboard
            </Link>
          </div>
        </div>
        <div className="position-absolute bottom-0 start-0 w-100" style={{ height: '5px', backgroundColor: '#388e3c' }}></div>
      </header>

      {/* Main Content */}
      <div className="container py-4">
        <div className="row mb-4">
          <div className="col-12 d-flex justify-content-between align-items-center">
            <h2 className="text-success">Manage Quizzes</h2>
            <button 
              className="btn btn-success" 
              onClick={() => {
                setShowForm(!showForm);
                if (!showForm) {
                  setNewQuiz({ title: '', description: '', questions: [], timeLimit: 30 });
                  setEditingQuiz(null);
                }
              }}
            >
              {showForm ? 'Cancel' : 'Create New Quiz'}
            </button>
          </div>
        </div>

        {/* Quiz Creation Form */}
        {showForm && (
          <div className="row mb-4">
            <div className="col-12">
              <div className="card shadow">
                <div className="card-body">
                  <h3 className="text-success mb-3">{editingQuiz ? 'Edit Quiz' : 'Create New Quiz'}</h3>
                  <form onSubmit={editingQuiz ? handleUpdateQuiz : handleAddQuiz}>
                    <div className="mb-3">
                      <label htmlFor="quizTitle" className="form-label">Quiz Title</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        id="quizTitle"
                        value={newQuiz.title}
                        onChange={(e) => setNewQuiz({...newQuiz, title: e.target.value})}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="quizDescription" className="form-label">Description</label>
                      <textarea 
                        className="form-control" 
                        id="quizDescription"
                        value={newQuiz.description}
                        onChange={(e) => setNewQuiz({...newQuiz, description: e.target.value})}
                        required
                      ></textarea>
                    </div>

                    <div className="mb-3">
                      <label htmlFor="timeLimit" className="form-label">Time Limit (minutes)</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        id="timeLimit"
                        value={newQuiz.timeLimit}
                        onChange={(e) => setNewQuiz({...newQuiz, timeLimit: parseInt(e.target.value)})}
                        min="1"
                        required
                      />
                    </div>
                    
                    <hr className="my-4" />
                    
                    <h4 className="mb-3">Add Questions</h4>
                    
                    <div className="mb-3">
                      <label htmlFor="questionText" className="form-label">Question Text</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        id="questionText"
                        value={currentQuestion.questionText}
                        onChange={(e) => setCurrentQuestion({...currentQuestion, questionText: e.target.value})}
                        required
                      />
                    </div>
                    
                    <div className="mb-3">
                      <label className="form-label">Options</label>
                      {currentQuestion.options.map((option, index) => (
                        <div key={index} className="input-group mb-2">
                          <div className="input-group-text">
                            <input 
                              type="radio" 
                              name="correctAnswer" 
                              checked={currentQuestion.correctAnswer === index}
                              onChange={() => handleCorrectAnswerChange(index)}
                            />
                          </div>
                          <input 
                            type="text" 
                            className="form-control" 
                            placeholder={`Option ${index + 1}`}
                            value={option}
                            onChange={(e) => handleOptionChange(index, e.target.value)}
                            required
                          />
                        </div>
                      ))}
                    </div>
                    
                    <button 
                      type="button" 
                      className="btn btn-outline-success mb-3"
                      onClick={handleAddQuestion}
                    >
                      Add Question
                    </button>
                    
                    <div className="mb-3">
                      <h5>Current Questions ({newQuiz.questions.length})</h5>
                      {newQuiz.questions.length > 0 ? (
                        <div className="list-group">
                          {newQuiz.questions.map((q, index) => (
                            <div key={index} className="list-group-item">
                              <div className="d-flex justify-content-between align-items-center">
                                <div>
                                  <strong>Q{index + 1}:</strong> {q.questionText}
                                  <div className="mt-1">
                                    <small className="text-muted">
                                      Correct Answer: {q.options[q.correctAnswer]}
                                    </small>
                                  </div>
                                </div>
                                <button 
                                  type="button" 
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => {
                                    const updatedQuestions = [...newQuiz.questions];
                                    updatedQuestions.splice(index, 1);
                                    setNewQuiz({...newQuiz, questions: updatedQuestions});
                                  }}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted">No questions added yet</p>
                      )}
                    </div>
                    
                    <button type="submit" className="btn btn-success">
                      {editingQuiz ? 'Update Quiz' : 'Create Quiz'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quizzes List */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : (
          <div className="row g-4">
            {quizzes.length > 0 ? (
              quizzes.map(quiz => (
                <div className="col-md-6 col-lg-4" key={quiz.id}>
                  <div className="card h-100 rounded-3 shadow"
                       style={{ transition: 'transform 0.3s' }}
                       onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                       onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}> 
                    <div className="card-body">
                      <h3 className="text-success">{quiz.title}</h3>
                      <p>{quiz.description}</p>
                      <div className="mb-3">
                        <p><strong>Questions:</strong> {quiz.questions.length}</p>
                        <p><strong>Time Limit:</strong> {quiz.timeLimit} minutes</p>
                        <p>
                          <strong>Participants:</strong> {quizResults[quiz.id]?.length || 0}
                          {quizResults[quiz.id]?.length > 0 && (
                            <button 
                              className="btn btn-sm btn-outline-success ms-2"
                              onClick={() => toggleParticipants(quiz.id)}
                            >
                              {showParticipants[quiz.id] ? 'Hide' : 'Show'}
                            </button>
                          )}
                        </p>
                        
                        {showParticipants[quiz.id] && quizResults[quiz.id]?.length > 0 && (
                          <div className="mt-2 p-2 bg-light rounded">
                            <h6>Participants:</h6>
                            <ul className="list-group">
                              {quizResults[quiz.id]
                                .sort((a, b) => b.completedAt - a.completedAt)
                                .map((result, index) => (
                                <li key={index} className="list-group-item d-flex justify-content-between align-items-center">
                                  <span>{result.userEmail}</span>
                                  <span className="badge bg-success rounded-pill">
                                    {Math.round(result.score)}%
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      <div className="d-flex gap-2">
                        <button 
                          className="btn btn-success"
                          onClick={() => handleEditQuiz(quiz)}
                        >
                          Edit Quiz
                        </button>
                        <button 
                          className="btn btn-outline-danger"
                          onClick={() => handleDeleteQuiz(quiz.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-12 text-center py-5">
                <p className="text-muted">No quizzes available. Create your first quiz!</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-success text-white py-3 text-center">
        <p className="mb-0">&copy; 2025 Hunyani Paper and Packaging. All Rights Reserved.</p>
      </footer>
    </>
  );
};

export default SetQuiz; 