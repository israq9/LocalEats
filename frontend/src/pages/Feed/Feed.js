import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  CircularProgress,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Avatar,
  IconButton,
} from '@mui/material';
import { 
  Add as AddIcon,
  EmojiEvents,
  Restaurant,
  PhotoCamera,
  MenuBook,
  Favorite,
  Comment,
  Share,
  Schedule,
  People,
  Star
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import PostCard from '../../components/Feed/PostCard';
import FeedItemCard from '../../components/Feed/FeedItemCard';
import CreatePostDialog from '../../components/Feed/CreatePostDialog';
import UserSuggestions from '../../components/Feed/UserSuggestions';
import TrendingTopics from '../../components/Feed/TrendingTopics';
import { formatDistanceToNow } from 'date-fns';

const Feed = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createPostOpen, setCreatePostOpen] = useState(false);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      const response = await axios.get('http://localhost:5001/api/feed', {
        headers
      });
      setPosts(response.data.feedItems || []);
    } catch (error) {
      console.error('Error fetching feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts]);
    setCreatePostOpen(false);
  };

  const handlePostUpdate = (updatedPost) => {
    setPosts(posts.map(post => 
      post._id === updatedPost._id ? updatedPost : post
    ));
  };

  const handlePostDelete = (postId) => {
    setPosts(posts.filter(post => post._id !== postId));
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Grid container spacing={3}>
        {/* Left Sidebar */}
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              {user ? `Welcome back, ${user.name}!` : 'Welcome to LocalEats!'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {user ? (
                user.userType === 'foodie' ? 'Food Explorer' : 
                user.userType === 'restaurant' ? 'Restaurant Owner' : 'Administrator'
              ) : 'Discover amazing food experiences'}
            </Typography>
            {user?.isInfluencer && (
              <Typography variant="caption" color="primary" sx={{ display: 'block', mt: 1 }}>
                ✨ Verified Influencer
              </Typography>
            )}
          </Paper>
          <UserSuggestions />
        </Grid>

        {/* Main Feed */}
        <Grid item xs={12} md={6}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h4" gutterBottom>
              Your Feed
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Discover what's happening in the food world
            </Typography>
          </Box>

          {posts.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" gutterBottom>
                No posts yet!
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user ? 'Follow some users or restaurants to see their posts here.' : 'Sign up to create posts and interact with the community!'}
              </Typography>
            </Paper>
          ) : (
            posts.map((item) => (
              <FeedItemCard
                key={item._id}
                item={item}
                onLike={(id) => console.log('Like:', id)}
                onComment={(id) => console.log('Comment:', id)}
                onShare={(id) => console.log('Share:', id)}
              />
            ))
          )}
        </Grid>

        {/* Right Sidebar */}
        <Grid item xs={12} md={3}>
          <TrendingTopics />
        </Grid>
      </Grid>

      {/* Floating Action Button - Only show for authenticated users */}
      {user && (
        <Fab
          color="primary"
          aria-label="create post"
          sx={{
            position: 'fixed',
            bottom: 16,
            right: 16,
          }}
          onClick={() => setCreatePostOpen(true)}
        >
          <AddIcon />
        </Fab>
      )}

      {/* Create Post Dialog */}
      <CreatePostDialog
        open={createPostOpen}
        onClose={() => setCreatePostOpen(false)}
        onPostCreated={handlePostCreated}
      />
    </Container>
  );
};

export default Feed;
