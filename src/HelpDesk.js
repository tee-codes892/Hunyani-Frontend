import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { getEmployee } from './api/employees';
import { getInbox, getChatMessages, sendChatMessage } from './api/chats';
import styled from 'styled-components';
import Swal from 'sweetalert2';

function otherParticipantId(chatId, myId) {
  const parts = String(chatId).split('_');
  return parts.find((p) => p !== myId) || parts[0];
}

// Updated styled components for modern chat UI
const ChatBox = styled.div`
  background: white;
  border-radius: 12px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.08);
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 500px;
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

const Avatar = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: ${props => props.color || '#e0e0e0'};
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  color: white;
  margin-right: ${props => props.right ? '0' : '10px'};
  margin-left: ${props => props.right ? '10px' : '0'};
`;

const MessageGroup = styled.div`
  display: flex;
  margin-bottom: 20px;
  flex-direction: ${props => props.sent ? 'row-reverse' : 'row'};
  align-items: flex-end;
`;

const MessageContent = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
`;

const ChatForm = styled.form`
  display: flex;
  padding: 15px;
  border-top: 1px solid #e0e0e0;
  background-color: white;
`;

const ChatInput = styled.input`
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 24px;
  margin-right: 10px;
  font-size: 14px;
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
  border-radius: 50%;
  width: 46px;
  height: 46px;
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

const ContactsList = styled.div`
  border-right: 1px solid #e0e0e0;
  padding: 10px;
  overflow-y: auto;
  height: 100%;
  background-color: white;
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

const ContactDetails = styled.div`
  margin-left: 12px;
`;

// Fix message text paragraph display
const MessageText = styled.p`
  margin-bottom: 0;
  white-space: normal;
  word-break: break-word;
  overflow-wrap: break-word;
  text-align: left;
  display: inline;
`;

const getInitials = (firstName, lastName) => {
  return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
};

const getAvatarColor = (name) => {
  const colors = [
    '#f44336', '#e91e63', '#9c27b0', '#673ab7',
    '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4',
    '#009688', '#4caf50', '#8bc34a', '#cddc39',
    '#ffeb3b', '#ffc107', '#ff9800', '#ff5722'
  ];

  // Simple hash function to get deterministic color based on name
  let hash = 0;
  for (let i = 0; i < name?.length || 0; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
};

const Container = styled.div`
  padding: 20px;
  background: #f5f5f5;
  min-height: 100vh;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
`;

const SuggestionCard = styled.div`
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 15px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  
  &:hover {
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
  }
`;

const SuggestionText = styled.p`
  margin: 0;
  font-size: 16px;
  line-height: 1.5;
  color: #333;
`;

const SuggestionMeta = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #eee;
  font-size: 14px;
  color: #666;
`;

const Badge = styled.span`
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  background-color: ${props => props.read ? '#e8f5e9' : '#fff3e0'};
  color: ${props => props.read ? '#2e7d32' : '#ef6c00'};
`;

const ActionButton = styled.button`
  background: none;
  border: none;
  color: #4caf50;
  cursor: pointer;
  padding: 4px 8px;
  font-size: 14px;
  border-radius: 4px;
  transition: all 0.2s;
  
  &:hover {
    background: #e8f5e9;
  }
  
  &:disabled {
    color: #9e9e9e;
    cursor: not-allowed;
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  
  i {
    font-size: 3rem;
    color: #9e9e9e;
    margin-bottom: 20px;
  }
  
  h3 {
    color: #333;
    margin-bottom: 10px;
  }
  
  p {
    color: #666;
  }
`;

const FilterBar = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  padding: 15px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
`;

const FilterButton = styled.button`
  padding: 8px 16px;
  border-radius: 20px;
  border: none;
  background: ${props => props.active ? '#4caf50' : '#e0e0e0'};
  color: ${props => props.active ? 'white' : '#333'};
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    transform: translateY(-1px);
  }
`;

const ChatHeader = styled.div`
  padding: 15px;
  border-bottom: 1px solid #e0e0e0;
  background-color: #f8f9fa;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const AnonymousLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #666;
  font-size: 14px;
  
  i {
    color: #4caf50;
  }
`;

const HelpDesk = () => {
  const { currentUser } = useAuth();
  const [activeChats, setActiveChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return undefined;

    let cancelled = false;
    let inboxTimer;

    (async () => {
      try {
        const emp = await getEmployee(currentUser.uid);
        if (emp.role !== 'hr') {
          await Swal.fire({
            icon: 'error',
            title: 'Access Denied',
            text: 'You do not have HR permissions to view chats',
          });
          setLoading(false);
          return;
        }
      } catch {
        setLoading(false);
        return;
      }

      const pollInbox = async () => {
        if (cancelled) return;
        try {
          const inbox = await getInbox();
          const list = Array.isArray(inbox) ? inbox : [];
          const mapped = list.map((item) => {
            const cid = item.chatId || item.chat_id || item.id;
            const empId =
              item.employeeId ||
              item.employee_id ||
              otherParticipantId(cid, currentUser.uid);
            return {
              id: cid,
              lastMessage: item.lastMessage || item.last_message || item.text,
              timestamp: item.timestamp,
              employeeId: empId,
              unread: item.unread ?? item.is_read === false,
            };
          });
          setActiveChats(mapped);
        } catch (e) {
          console.error(e);
        } finally {
          setLoading(false);
        }
      };

      await pollInbox();
      inboxTimer = setInterval(pollInbox, 5000);
    })();

    return () => {
      cancelled = true;
      if (inboxTimer) clearInterval(inboxTimer);
    };
  }, [currentUser]);

  useEffect(() => {
    if (!selectedChat || !currentUser) return;

    const loadMessages = async () => {
      try {
        const list = await getChatMessages(selectedChat.id);
        const messageList = list
          .map((m) => ({
            id: m.id,
            text: m.text,
            timestamp: m.timestamp,
            isFromEmployee: m.sender === selectedChat.employeeId,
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
      } catch (e) {
        console.error(e);
      }
    };

    loadMessages();
    const timer = setInterval(loadMessages, 4000);
    return () => clearInterval(timer);
  }, [selectedChat, currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || !selectedChat || !currentUser) return;

    try {
      await sendChatMessage(selectedChat.id, {
        text: newMessage.trim(),
        receiver: selectedChat.employeeId,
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

  if (loading) {
    return (
      <Container>
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2 text-muted">Loading chats...</p>
        </div>
      </Container>
    );
  }

  return (
    <Container>
      <Header>
        <div>
          <h1 className="text-success mb-0">Anonymous Employee Chats</h1>
          <p className="text-muted mb-0">Respond to employee inquiries anonymously</p>
        </div>
        <Link to="/dashboard" className="btn btn-outline-secondary">
          Back to Dashboard
        </Link>
      </Header>

      <div className="row">
        <div className="col-md-4">
          <div className="card shadow-sm">
            <div className="card-header bg-light">
              <h5 className="mb-0">Active Conversations</h5>
            </div>
            <div className="card-body p-0">
              <ContactsList>
                {activeChats.length === 0 ? (
                  <div className="text-center py-4 text-muted">
                    <i className="bi bi-chat-dots" style={{ fontSize: '2rem' }}></i>
                    <p className="mt-2">No active conversations</p>
                  </div>
                ) : (
                  activeChats.map((chat) => (
                    <ContactItem
                      key={chat.id}
                      active={selectedChat?.id === chat.id}
                      onClick={() => setSelectedChat(chat)}
                    >
                      <div>
                        <div className="d-flex align-items-center gap-2">
                          <strong>Anonymous Employee</strong>
                          {chat.unread && <span className="badge bg-success">New</span>}
                        </div>
                        <div className="text-muted small">
                          {chat.lastMessage?.substring(0, 30)}...
                        </div>
                        <div className="text-muted smaller">
                          {chat.timestamp ? (chat.timestamp.toDate ? chat.timestamp.toDate() : new Date(chat.timestamp)).toLocaleString() : ''}
                        </div>
                      </div>
                    </ContactItem>
                  ))
                )}
              </ContactsList>
            </div>
          </div>
        </div>

        <div className="col-md-8">
          <ChatBox>
            {selectedChat ? (
              <>
                <ChatHeader>
                  <AnonymousLabel>
                    <i className="bi bi-shield-lock"></i>
                    Anonymous Conversation
                  </AnonymousLabel>
                </ChatHeader>
                <MessagesContainer>
                  {messages.map((message) => (
                    <div key={message.id}>
                      <Message sent={!message.isFromEmployee}>
                        <MessageText>{message.text}</MessageText>
                      </Message>
                      <MessageInfo sent={!message.isFromEmployee}>
                        {message.timestamp ? (message.timestamp.toDate ? message.timestamp.toDate() : new Date(message.timestamp)).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : ''}
                      </MessageInfo>
                    </div>
                  ))}
                </MessagesContainer>
                <ChatForm onSubmit={handleSubmit}>
                  <ChatInput
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your response..."
                  />
                  <SendButton type="submit" disabled={!newMessage.trim()}>
                    <i className="bi bi-send"></i>
                  </SendButton>
                </ChatForm>
              </>
            ) : (
              <div className="d-flex align-items-center justify-content-center h-100">
                <div className="text-center text-muted">
                  <i className="bi bi-chat-dots" style={{ fontSize: '3rem' }}></i>
                  <h5 className="mt-3">Select a conversation</h5>
                  <p>Choose from the list on the left to view messages</p>
                </div>
              </div>
            )}
          </ChatBox>
        </div>
      </div>
    </Container>
  );
};

export default HelpDesk; 