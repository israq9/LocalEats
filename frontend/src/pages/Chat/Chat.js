import React, { useState, useEffect, useRef } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  TextField,
  IconButton,
  Badge,
  Divider,
  InputAdornment,
  Chip,
} from '@mui/material';
import {
  Send,
  Search,
  Circle,
  Restaurant,
  Verified,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';

const Chat = () => {
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('newMessage', handleNewMessage);
      socket.on('messageRead', handleMessageRead);
      
      return () => {
        socket.off('newMessage');
        socket.off('messageRead');
      };
    }
  }, [socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/chat/conversations');
      setConversations(response.data.conversations);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await axios.get(`http://localhost:5001/api/chat/conversations/${conversationId}/messages`);
      setMessages(response.data.messages);
      
      // Mark messages as read
      await axios.put(`http://localhost:5001/api/chat/conversations/${conversationId}/read`);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleNewMessage = (message) => {
    if (activeConversation && message.conversation === activeConversation._id) {
      setMessages(prev => [...prev, message]);
    }
    
    // Update conversation list
    setConversations(prev => 
      prev.map(conv => 
        conv._id === message.conversation
          ? { ...conv, lastMessage: message, unreadCount: conv.unreadCount + 1 }
          : conv
      )
    );
  };

  const handleMessageRead = (data) => {
    setConversations(prev => 
      prev.map(conv => 
        conv._id === data.conversationId
          ? { ...conv, unreadCount: 0 }
          : conv
      )
    );
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeConversation) return;

    try {
      const messageData = {
        conversationId: activeConversation._id,
        content: newMessage.trim(),
      };

      const response = await axios.post('http://localhost:5001/api/chat/messages', messageData);
      
      setMessages(prev => [...prev, response.data.message]);
      setNewMessage('');
      
      // Emit socket event
      if (socket) {
        socket.emit('sendMessage', response.data.message);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const isUserOnline = (userId) => {
    return onlineUsers.some(onlineUser => onlineUser.userId === userId);
  };

  const getOtherParticipant = (conversation) => {
    return conversation.participants.find(p => p._id !== user._id);
  };

  const filteredConversations = conversations.filter(conv => {
    const otherParticipant = getOtherParticipant(conv);
    return otherParticipant?.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const ConversationItem = ({ conversation }) => {
    const otherParticipant = getOtherParticipant(conversation);
    const isOnline = isUserOnline(otherParticipant?._id);
    const isActive = activeConversation?._id === conversation._id;

    return (
      <ListItem
        button
        selected={isActive}
        onClick={() => {
          setActiveConversation(conversation);
          fetchMessages(conversation._id);
        }}
        sx={{
          borderRadius: 1,
          mb: 0.5,
          '&.Mui-selected': {
            backgroundColor: 'primary.light',
            '&:hover': {
              backgroundColor: 'primary.light',
            },
          },
        }}
      >
        <ListItemAvatar>
          <Badge
            overlap="circular"
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            badgeContent={
              isOnline ? (
                <Circle sx={{ color: 'success.main', fontSize: 12 }} />
              ) : null
            }
          >
            <Avatar src={otherParticipant?.profilePicture}>
              {otherParticipant?.name?.charAt(0)}
            </Avatar>
          </Badge>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="body1" fontWeight={isActive ? 'bold' : 'medium'}>
                {otherParticipant?.name}
              </Typography>
              {otherParticipant?.isInfluencer && (
                <Verified fontSize="small" color="primary" />
              )}
              {otherParticipant?.userType === 'restaurant' && (
                <Restaurant fontSize="small" color="secondary" />
              )}
            </Box>
          }
          secondary={
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '150px',
                }}
              >
                {conversation.lastMessage?.content || 'No messages yet'}
              </Typography>
              <Box display="flex" alignItems="center" gap={1}>
                {conversation.lastMessage && (
                  <Typography variant="caption" color="text.secondary">
                    {formatDistanceToNow(new Date(conversation.lastMessage.createdAt), { addSuffix: true })}
                  </Typography>
                )}
                {conversation.unreadCount > 0 && (
                  <Chip
                    label={conversation.unreadCount}
                    size="small"
                    color="primary"
                    sx={{ height: 20, minWidth: 20 }}
                  />
                )}
              </Box>
            </Box>
          }
        />
      </ListItem>
    );
  };

  const MessageBubble = ({ message }) => {
    const isOwnMessage = message.sender._id === user._id;
    
    return (
      <Box
        display="flex"
        justifyContent={isOwnMessage ? 'flex-end' : 'flex-start'}
        mb={1}
      >
        <Box
          sx={{
            maxWidth: '70%',
            p: 1.5,
            borderRadius: 2,
            backgroundColor: isOwnMessage ? 'primary.main' : 'grey.200',
            color: isOwnMessage ? 'white' : 'text.primary',
          }}
        >
          <Typography variant="body2">
            {message.content}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 0.5,
              opacity: 0.7,
              fontSize: '0.7rem',
            }}
          >
            {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
          </Typography>
        </Box>
      </Box>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Messages
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Connect with fellow foodies and restaurants
      </Typography>

      <Grid container spacing={2} sx={{ height: '70vh' }}>
        {/* Conversations List */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>
            <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
              <List sx={{ p: 1 }}>
                {filteredConversations.map((conversation) => (
                  <ConversationItem key={conversation._id} conversation={conversation} />
                ))}
              </List>
              {filteredConversations.length === 0 && (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No conversations found
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Chat Area */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {activeConversation ? (
              <>
                {/* Chat Header */}
                <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Avatar src={getOtherParticipant(activeConversation)?.profilePicture}>
                      {getOtherParticipant(activeConversation)?.name?.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="h6">
                        {getOtherParticipant(activeConversation)?.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {isUserOnline(getOtherParticipant(activeConversation)?._id) ? 'Online' : 'Offline'}
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* Messages */}
                <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
                  {messages.map((message) => (
                    <MessageBubble key={message._id} message={message} />
                  ))}
                  <div ref={messagesEndRef} />
                </Box>

                {/* Message Input */}
                <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
                  <TextField
                    fullWidth
                    multiline
                    maxRows={3}
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={sendMessage}
                            disabled={!newMessage.trim()}
                            color="primary"
                          >
                            <Send />
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>
              </>
            ) : (
              <Box
                sx={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                }}
              >
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Select a conversation
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Choose a conversation from the list to start chatting
                  </Typography>
                </Box>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Chat;
