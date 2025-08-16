import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  Chip,
  Box,
} from '@mui/material';
import { TrendingUp } from '@mui/icons-material';
import axios from 'axios';

const TrendingTopics = () => {
  const [trends, setTrends] = useState([]);

  useEffect(() => {
    fetchTrends();
  }, []);

  const fetchTrends = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/posts/trending');
      setTrends(response.data.trends || []);
    } catch (error) {
      console.error('Error fetching trends:', error);
      // Set some default trending topics
      setTrends([
        { tag: 'pizza', count: 45 },
        { tag: 'sushi', count: 32 },
        { tag: 'vegan', count: 28 },
        { tag: 'dessert', count: 24 },
        { tag: 'spicy', count: 19 },
      ]);
    }
  };

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Box display="flex" alignItems="center" gap={1} mb={2}>
        <TrendingUp color="primary" />
        <Typography variant="h6">
          Trending Now
        </Typography>
      </Box>
      <List dense>
        {(trends || []).map((trend, index) => (
          <ListItem key={index} sx={{ px: 0 }}>
            <ListItemText
              primary={
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" fontWeight="medium">
                    #{trend.tag}
                  </Typography>
                  <Chip
                    size="small"
                    label={trend.count}
                    color="primary"
                    variant="outlined"
                  />
                </Box>
              }
            />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
};

export default TrendingTopics;
