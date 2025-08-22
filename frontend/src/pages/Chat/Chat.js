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
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (user?._id) {
      fetchConversations();
    }
  }, [user?._id]);

  useEffect(() => {
    if (socket) {
      socket.on('newMessage', handleNewMessage);
      socket.on('new-message', handleNewMessage);
      socket.on('messageRead', handleMessageRead);
      
      return () => {
        socket.off('newMessage');
        socket.off('new-message');
        socket.off('messageRead');
      };
    }
  }, [socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Debounced user search for starting new chats
  useEffect(() => {
    let timeout;
    const run = async () => {
      if (!user?._id) return; // wait until authenticated
      if (!searchTerm || searchTerm.trim().length < 2) {
        setSearchResults([]);
        return;
      }
      try {
        setSearching(true);
        const res = await axios.get(`http://localhost:5001/api/users/search?q=${encodeURIComponent(searchTerm.trim())}`);
        setSearchResults(res.data || []);
      } catch (e) {
        if (e.response) {
          console.error('User search failed:', e.response.status, e.response.data);
        } else {
          console.error('User search failed:', e.message || e);
        }
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    };
    timeout = setTimeout(run, 300);
    return () => clearTimeout(timeout);
  }, [searchTerm, user?._id]);

  const fetchConversations = async () => {
    try {
      // Backend returns an array of chats at /api/chats
      const response = await axios.get('http://localhost:5001/api/chats');
      setConversations(response.data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      // Backend returns an array of messages at /api/chats/:chatId/messages
      const response = await axios.get(`http://localhost:5001/api/chats/${conversationId}/messages`);
      setMessages(response.data);
      // Mark as read
      await axios.put(`http://localhost:5001/api/chats/${conversationId}/read`);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleNewMessage = (message) => {
    const normalized = {
      ...message,
      sender: message?.sender && typeof message.sender === 'object' ? message.sender : { _id: message.sender },
    };
    if (activeConversation && (normalized.conversation === activeConversation._id || normalized.chatId === activeConversation._id)) {
      setMessages(prev => [...prev, normalized]);
    }
    
    // Update conversation list
    setConversations(prev => 
      prev.map(conv => 
        conv._id === (normalized.conversation || normalized.chatId)
          ? { ...conv, lastMessage: normalized, unreadCount: (conv.unreadCount || 0) + 1 }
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
      const content = newMessage.trim();
      const response = await axios.post(`http://localhost:5001/api/chats/${activeConversation._id}/messages`, {
        content,
      });
      const saved = response.data;
      setMessages(prev => [...prev, saved]);
      setNewMessage('');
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
    if (!conversation?.participants) return undefined;
    // Participants may be objects or ids; normalize to id string
    return conversation.participants.find(p => (
      (typeof p === 'object' ? p._id : p) !== user._id
    ));
  };

  const getConversationTitle = (conversation) => {
    if (!conversation) return '';
    if (conversation.chatType === 'group' && conversation.chatName) return conversation.chatName;
    if (conversation.chatType === 'restaurant' && conversation.restaurant?.name) return conversation.restaurant.name;
    const other = getOtherParticipant(conversation);
    if (!other) return '';
    return typeof other === 'object' ? (other.name || '') : '';
  };

  const getConversationAvatar = (conversation) => {
    if (!conversation) return { src: undefined, text: '' };
    if (conversation.chatType === 'group') {
      return { src: conversation.chatImage, text: conversation.chatName?.charAt(0) || 'G' };
    }
    if (conversation.chatType === 'restaurant') {
      return { src: undefined, text: conversation.restaurant?.name?.charAt(0) || 'R' };
    }
    const other = getOtherParticipant(conversation);
    if (other && typeof other === 'object') {
      return { src: other.profilePicture, text: (other.name || '').charAt(0) };
    }
    return { src: undefined, text: '' };
  };

  const filteredConversations = conversations.filter(conv => {
    const title = getConversationTitle(conv);
    return title.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const ConversationItem = ({ conversation }) => {
    const otherParticipant = getOtherParticipant(conversation);
    const isOnline = conversation.chatType === 'direct' && isUserOnline(typeof otherParticipant === 'object' ? otherParticipant?._id : otherParticipant);
    const isActive = activeConversation?._id === conversation._id;
    const title = getConversationTitle(conversation);
    const avatar = getConversationAvatar(conversation);

    return (
      <ListItem
        button
        selected={isActive}
        onClick={() => {
          setActiveConversation(conversation);
          fetchMessages(conversation._id);
          // Join socket room for this chat
          if (socket) {
            socket.emit('join-chat', conversation._id);
          }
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
            <Avatar src={avatar.src}>
              {avatar.text}
            </Avatar>
          </Badge>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="body1" fontWeight={isActive ? 'bold' : 'medium'}>
                {title}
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
                    {formatDistanceToNow(new Date(conversation.lastMessage.timestamp || conversation.lastMessage.createdAt || Date.now()), { addSuffix: true })}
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

  const SearchResultItem = ({ person }) => {
    const isOnline = isUserOnline(person._id);
    const existing = conversations.find(c => c.chatType !== 'group' && c.participants?.some(p => (typeof p === 'object' ? p._id : p) === person._id));

    const startDirectChat = async () => {
      try {
        if (existing) {
          setActiveConversation(existing);
          fetchMessages(existing._id);
          if (socket) socket.emit('join-chat', existing._id);
          return;
        }
        const resp = await axios.post('http://localhost:5001/api/chats', {
          participants: [person._id],
          chatType: 'direct',
        });
        const chat = resp.data;
        setConversations(prev => [chat, ...prev]);
        setActiveConversation(chat);
        fetchMessages(chat._id);
        if (socket) socket.emit('join-chat', chat._id);
      } catch (err) {
        console.error('Failed to start chat:', err);
      }
    };

    return (
      <ListItem
        button
        onClick={startDirectChat}
        sx={{ borderRadius: 1, mb: 0.5 }}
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
            <Avatar src={person.profilePicture}>
              {person.name?.charAt(0)}
            </Avatar>
          </Badge>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="body1">{person.name}</Typography>
              {person.isInfluencer && <Verified fontSize="small" color="primary" />}
              {person.userType === 'restaurant' && <Restaurant fontSize="small" color="secondary" />}
            </Box>
          }
          secondary={existing ? 'Open conversation' : 'Start new chat'}
        />
      </ListItem>
    );
  };

  const MessageBubble = ({ message }) => {
    const senderId = message?.sender && typeof message.sender === 'object' ? message.sender._id : message.sender;
    const isOwnMessage = senderId === user._id;
    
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
              {searchTerm && (
                <>
                  <Divider />
                  <Box sx={{ px: 2, py: 1 }}>
                    <Typography variant="overline" color="text.secondary">
                      People
                    </Typography>
                  </Box>
                  <List sx={{ p: 1, pt: 0 }}>
                    {searching && (
                      <Box sx={{ px: 2, py: 1 }}>
                        <Typography variant="body2" color="text.secondary">Searching…</Typography>
                      </Box>
                    )}
                    {!searching && searchResults.map(p => (
                      <SearchResultItem key={p._id} person={p} />
                    ))}
                    {!searching && searchResults.length === 0 && searchTerm.trim().length >= 2 && (
                      <Box sx={{ px: 2, py: 1 }}>
                        <Typography variant="body2" color="text.secondary">No people found</Typography>
                      </Box>
                    )}
                  </List>
                </>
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
