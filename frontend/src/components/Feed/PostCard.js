import React, { useState } from 'react';
import {
  Card,
  CardHeader,
  CardMedia,
  CardContent,
  CardActions,
  Avatar,
  IconButton,
  Typography,
  Box,
  Chip,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Collapse,
} from '@mui/material';
import {
  Favorite,
  FavoriteBorder,
  Comment,
  Share,
  MoreVert,
  LocationOn,
  Star,
  Restaurant,
  ExpandMore,
  ExpandLess,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const PostCard = ({ post, onUpdate, onDelete }) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.likes?.includes(user?._id));
  const [likesCount, setLikesCount] = useState(post.likes?.length || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [newComment, setNewComment] = useState('');
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleLike = async () => {
    try {
      const response = await axios.post(`http://localhost:5001/api/posts/${post._id}/like`);
      setLiked(!liked);
      setLikesCount(response.data.likesCount);
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleComment = async () => {
    if (!newComment.trim()) return;

    try {
      const response = await axios.post(`http://localhost:5001/api/posts/${post._id}/comment`, {
        text: newComment,
      });
      setComments([...comments, response.data.comment]);
      setNewComment('');
      onUpdate({ ...post, comments: [...comments, response.data.comment] });
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:5001/api/posts/${post._id}`);
      onDelete(post._id);
      setDeleteDialogOpen(false);
    } catch (error) {
      console.error('Error deleting post:', error);
    }
  };

  const canDelete = user?._id === post.author?._id || user?.userType === 'admin';

  return (
    <>
      <Card sx={{ mb: 2, maxWidth: '100%' }}>
        <CardHeader
          avatar={
            <Avatar
              src={post.author?.profilePicture}
              alt={post.author?.name}
            >
              {post.author?.name?.charAt(0)}
            </Avatar>
          }
          action={
            <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)}>
              <MoreVert />
            </IconButton>
          }
          title={
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="subtitle1" fontWeight="bold">
                {post.author?.name}
              </Typography>
              {post.author?.isInfluencer && (
                <Chip size="small" label="Influencer" color="primary" />
              )}
              {post.author?.userType === 'restaurant' && (
                <Restaurant fontSize="small" color="secondary" />
              )}
            </Box>
          }
          subheader={
            <Box>
              <Typography variant="caption" color="text.secondary">
                {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
              </Typography>
              {post.content?.location?.name && (
                <Box display="flex" alignItems="center" gap={0.5} mt={0.5}>
                  <LocationOn fontSize="small" color="action" />
                  <Typography variant="caption" color="text.secondary">
                    {post.content.location.name}
                  </Typography>
                </Box>
              )}
            </Box>
          }
        />

        {post.content?.images?.length > 0 && (
          <CardMedia
            component="img"
            height="400"
            image={post.content.images[0]}
            alt="Post image"
            sx={{ objectFit: 'cover' }}
          />
        )}

        <CardContent>
          {post.content?.text && (
            <Typography variant="body1" paragraph>
              {post.content.text}
            </Typography>
          )}

          {/* Food Data */}
          {post.foodData && (
            <Box sx={{ mb: 2 }}>
              {post.foodData.dishName && (
                <Typography variant="h6" gutterBottom>
                  {post.foodData.dishName}
                </Typography>
              )}
              
              <Box display="flex" flexWrap="wrap" gap={1} mb={1}>
                {post.foodData.cuisine && (
                  <Chip size="small" label={post.foodData.cuisine} />
                )}
                {post.foodData.spiceLevel && (
                  <Chip size="small" label={`🌶️ ${post.foodData.spiceLevel}`} />
                )}
                {post.foodData.rating && (
                  <Box display="flex" alignItems="center" gap={0.5}>
                    <Star fontSize="small" color="warning" />
                    <Typography variant="body2">{post.foodData.rating}/5</Typography>
                  </Box>
                )}
              </Box>

              {post.foodData.allergens?.length > 0 && (
                <Box mb={1}>
                  <Typography variant="caption" color="warning.main">
                    ⚠️ Contains: {post.foodData.allergens.join(', ')}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {/* Recipe Data */}
          {post.recipeData && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="h6" gutterBottom>
                {post.recipeData.title}
              </Typography>
              <Box display="flex" gap={2} mb={1}>
                <Typography variant="caption">
                  ⏱️ {post.recipeData.cookingTime} min
                </Typography>
                <Typography variant="caption">
                  👥 {post.recipeData.servings} servings
                </Typography>
                <Typography variant="caption">
                  📊 {post.recipeData.difficulty}
                </Typography>
              </Box>
            </Box>
          )}
        </CardContent>

        <CardActions disableSpacing>
          <IconButton onClick={handleLike} color={liked ? 'error' : 'default'}>
            {liked ? <Favorite /> : <FavoriteBorder />}
          </IconButton>
          <Typography variant="body2">{likesCount}</Typography>

          <IconButton onClick={() => setShowComments(!showComments)}>
            <Comment />
          </IconButton>
          <Typography variant="body2">{comments.length}</Typography>

          <IconButton>
            <Share />
          </IconButton>
        </CardActions>

        <Collapse in={showComments} timeout="auto" unmountOnExit>
          <CardContent sx={{ pt: 0 }}>
            <Box sx={{ mb: 2 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleComment();
                  }
                }}
                InputProps={{
                  endAdornment: (
                    <Button size="small" onClick={handleComment}>
                      Post
                    </Button>
                  ),
                }}
              />
            </Box>

            {comments.map((comment, index) => (
              <Box key={index} sx={{ mb: 1, display: 'flex', gap: 1 }}>
                <Avatar size="small" src={comment.author?.profilePicture}>
                  {comment.author?.name?.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="body2">
                    <strong>{comment.author?.name}</strong> {comment.text}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                  </Typography>
                </Box>
              </Box>
            ))}
          </CardContent>
        </Collapse>
      </Card>

      {/* Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        {canDelete && (
          <MenuItem
            onClick={() => {
              setDeleteDialogOpen(true);
              setMenuAnchor(null);
            }}
          >
            Delete Post
          </MenuItem>
        )}
        <MenuItem onClick={() => setMenuAnchor(null)}>
          Report Post
        </MenuItem>
      </Menu>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Post</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this post?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PostCard;
