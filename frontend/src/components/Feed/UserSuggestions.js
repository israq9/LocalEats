import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Button,
  Box,
  Chip,
} from '@mui/material';
import { Restaurant, Verified } from '@mui/icons-material';
import axios from 'axios';

const UserSuggestions = () => {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/users/suggestions');
      setSuggestions(response.data.suggestions || []);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (userId) => {
    try {
      await axios.post(`http://localhost:5001/api/users/${userId}/follow`);
      setSuggestions(suggestions.filter(user => user._id !== userId));
    } catch (error) {
      console.error('Error following user:', error);
    }
  };

  if (loading) {
    return null;
  }

  if (!suggestions || suggestions.length === 0) {
    return null;
  }

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Suggested for You
      </Typography>
      <List dense>
        {(suggestions || []).slice(0, 5).map((user) => (
          <ListItem key={user._id} sx={{ px: 0 }}>
            <ListItemAvatar>
              <Avatar src={user.profilePicture}>
                {user.name?.charAt(0)}
              </Avatar>
            </ListItemAvatar>
            <ListItemText
              disableTypography
              primary={
                <Box display="flex" alignItems="center" gap={0.5}>
                  <Typography variant="body2" fontWeight="medium">
                    {user.name}
                  </Typography>
                  {user.isInfluencer && (
                    <Verified fontSize="small" color="primary" />
                  )}
                  {user.userType === 'restaurant' && (
                    <Restaurant fontSize="small" color="secondary" />
                  )}
                </Box>
              }
              secondary={
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    {user.followers?.length || 0} followers
                  </Typography>
                  {user.userType === 'restaurant' && (
                    <Chip
                      size="small"
                      label="Restaurant"
                      color="secondary"
                      sx={{ ml: 1, height: 16 }}
                    />
                  )}
                </Box>
              }
            />
            <Button
              size="small"
              variant="outlined"
              onClick={() => handleFollow(user._id)}
            >
              Follow
            </Button>
          </ListItem>
        ))}
      </List>
    </Paper>
  );
};

export default UserSuggestions;
