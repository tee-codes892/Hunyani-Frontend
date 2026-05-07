import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { getHrStaff } from './api/employees';
import { getChatMessages, sendChatMessage } from './api/chats';
import styled from 'styled-components';
import Swal from 'sweetalert2';
import RoleSidebar from './RoleSidebar';

const ChatContainer = styled.div`
  display: flex;
  flex-direction: row;
  min-height: 100vh;
  background: #f5f5f5;
`;

const ChatMain = styled.div`
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #e0e0e0;
`;

const PageTitle = styled.h1`
  color: #333;
  margin: 0;
`;

const BackButton = styled.button`
  background: none;
  border: none;
  color: #4caf50;
  cursor: pointer;
  font-weight: bold;
  display: flex;
  align-items: center;
  transition: all 0.2s;
  
  &:hover {
    transform: translateX(-3px);
  }
`;

const ChatBox = styled.div`
  background: white;
  border-radius: 12px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.08);
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const MessagesContainer = styled.div`
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  max-height: 60vh;
  background-color: #f8f9fa;
  display: flex;
  flex-direction: column;
`;

const Message = styled.div`
  margin-bottom: 15px;
  padding: 12px 16px;
  border-radius: 18px;
  max-width: 75%;
  word-wrap: break-word;
  position: relative;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  white-space: normal;
  display: inline-block;
  
  ${props => props.sent ? `
    background-color: #dcf8c6;
    color: #000;
    align-self: flex-end;
    border-bottom-right-radius: 5px;
    
    &:after {
      content: '';
      position: absolute;
      bottom: 0;
      right: -10px;
      width: 20px;
      height: 20px;
      background-color: #dcf8c6;
      border-bottom-left-radius: 16px;
      clip-path: polygon(0 0, 0% 100%, 100% 100%);
    }
  ` : `
    background-color: white;
    color: #000;
    align-self: flex-start;
    border-bottom-left-radius: 5px;
    
    &:after {
      content: '';
      position: absolute;
      bottom: 0;
      left: -10px;
      width: 20px;
      height: 20px;
      background-color: white;
      border-bottom-right-radius: 16px;
      clip-path: polygon(100% 0, 0% 100%, 100% 100%);
    }
  `}
`;

const MessageInfo = styled.div`
  font-size: 0.75rem;
  color: #757575;
  margin-top: 6px;
  display: flex;
  justify-content: ${props => props.sent ? 'flex-end' : 'flex-start'};
`;

const MessageText = styled.p`
  margin-bottom: 0;
  white-space: normal;
  word-break: break-word;
  overflow-wrap: break-word;
  text-align: left;
  display: inline;
`;

const ChatForm = styled.form`
  display: flex;
  padding: 15px;
  border-top: 1px solid #e0e0e0;
  background-color: white;
`;

const ChatInput = styled.textarea`
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  margin-right: 10px;
  font-size: 14px;
  min-height: 100px;
  resize: vertical;
  transition: all 0.2s;
  
  &:focus {
    outline: none;
    border-color: #4caf50;
    box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.2);
  }
`;

const SendButton = styled.button`
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 12px;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background-color: #388e3c;
    transform: scale(1.05);
  }

  &:disabled {
    background-color: #9e9e9e;
    cursor: not-allowed;
  }
`;

const ContactItem = styled.div`
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  transition: all 0.2s;
  
  &:hover {
    background-color: #f5f5f5;
  }
  
  ${props => props.active && `
    background-color: #e8f5e9;
    font-weight: bold;
  `}
`;

const ContactsList = styled.div`
  border-right: 1px solid #e0e0e0;
  padding: 10px;
  overflow-y: auto;
  height: 100%;
  background-color: white;
`;

const InfoBox = styled.div`
  background-color: #e8f5e9;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  
  h5 {
    color: #2e7d32;
    margin-bottom: 10px;
  }
  
  p {
    color: #1b5e20;
    margin-bottom: 0;
  }
`;

const AnonymousChat = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [hrStaff, setHrStaff] = useState([]);
  const [selectedHr, setSelectedHr] = useState(null);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true });
      return;
    }

    const fetchHrStaff = async () => {
      try {
        const hrList = await getHrStaff();
        setHrStaff(hrList.map((h) => ({ id: h.id })));
      } catch (error) {
        console.error('Error fetching HR staff:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHrStaff();
  }, [navigate, currentUser]);

  useEffect(() => {
    if (!selectedHr?.id || !currentUser) return;

    const chatId = [currentUser.uid, selectedHr.id].sort().join('_');

    const loadMessages = async () => {
      try {
        const list = await getChatMessages(chatId);
        const messageList = list
          .map((m) => ({
            id: m.id,
            text: m.text,
            timestamp: m.timestamp,
            isFromEmployee: m.sender === currentUser.uid,
          }))
          .sort((a, b) => {
            const ta = a.timestamp?.toDate
              ? a.timestamp.toDate().getTime()
              : new Date(a.timestamp).getTime();
            const tb = b.timestamp?.toDate
              ? b.timestamp.toDate().getTime()
              : new Date(b.timestamp).getTime();
            return ta - tb;
          });
        setMessages(messageList);
      } catch (error) {
        console.error('Error loading messages:', error);
      }
    };

    loadMessages();
    const timer = setInterval(loadMessages, 4000);
    return () => clearInterval(timer);
  }, [selectedHr, currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || !selectedHr || !currentUser) return;

    const chatId = [currentUser.uid, selectedHr.id].sort().join('_');

    try {
      await sendChatMessage(chatId, {
        text: newMessage.trim(),
        receiver: selectedHr.id,
      });
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      await Swal.fire({
        icon: 'error',
        title: 'Message Not Sent',
        text: 'Failed to send message. Please try again.',
      });
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <ChatContainer>
        <RoleSidebar activeKey="chat" />
        <ChatMain>
          <div className="d-flex justify-content-center align-items-center" style={{ height: '100%' }}>
            <div className="text-center">
              <div className="spinner-border text-success mb-3" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="text-muted">Loading chat...</p>
            </div>
          </div>
        </ChatMain>
      </ChatContainer>
    );
  }

  return (
    <ChatContainer>
      <RoleSidebar activeKey="chat" />
      <ChatMain>
      <Header>
        <BackButton onClick={handleBack}>
          <i className="bi bi-arrow-left me-2"></i> Back
        </BackButton>
        <PageTitle>Anonymous Chat with HR</PageTitle>
        <div></div>
      </Header>

      <InfoBox>
        <h5><i className="bi bi-shield-lock me-2"></i>Anonymous Communication</h5>
        <p>
          This is an anonymous chat system. Your identity is kept confidential when communicating with HR.
          Feel free to discuss any concerns or issues openly.
        </p>
      </InfoBox>

      <div className="row" style={{ flex: 1 }}>
        <div className="col-md-3">
          <ContactsList>
            <h6 className="mb-3 px-2">Select HR Representative</h6>
            {hrStaff.map((hr, index) => (
              <ContactItem
                key={hr.id}
                active={selectedHr?.id === hr.id}
                onClick={() => setSelectedHr(hr)}
              >
                <div>
                  <strong>HR Representative #{index + 1}</strong>
                </div>
              </ContactItem>
            ))}
          </ContactsList>
        </div>

        <div className="col-md-9">
          <ChatBox>
            <MessagesContainer>
              {!selectedHr ? (
                <div className="text-center text-muted my-5">
                  <i className="bi bi-chat-dots" style={{ fontSize: '3rem' }}></i>
                  <h5 className="mt-3">Select an HR Representative</h5>
                  <p>Choose a representative to start an anonymous conversation</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center text-muted my-5">
                  <i className="bi bi-chat-dots" style={{ fontSize: '3rem' }}></i>
                  <h5 className="mt-3">No messages yet</h5>
                  <p>Start the conversation!</p>
                </div>
              ) : (
                messages.map((message) => (
                  <div key={message.id}>
                    <Message sent={message.isFromEmployee}>
                      <MessageText>{message.text}</MessageText>
                    </Message>
                    <MessageInfo sent={message.isFromEmployee}>
                      {message.timestamp
                        ? (message.timestamp.toDate
                          ? new Date(message.timestamp.toDate())
                          : new Date(message.timestamp)
                        ).toLocaleString([], { hour: '2-digit', minute: '2-digit' })
                        : 'Sending...'}
                    </MessageInfo>
                  </div>
                ))
              )}
            </MessagesContainer>

            <ChatForm onSubmit={handleSubmit}>
              <ChatInput
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={selectedHr ? "Type your message..." : "Select an HR representative first..."}
                disabled={!selectedHr}
              />
              <SendButton type="submit" disabled={!newMessage.trim() || !selectedHr}>
                <i className="bi bi-send me-2"></i>
                Send
              </SendButton>
            </ChatForm>
          </ChatBox>
        </div>
      </div>
      </ChatMain>
    </ChatContainer>
  );
};

export default AnonymousChat; 