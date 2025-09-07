import React from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Box,
  Chip,
  Avatar,
  IconButton,
  Button,
  CardMedia,
} from '@mui/material';
import {
  EmojiEvents,
  Restaurant,
  PhotoCamera,
  MenuBook,
  Favorite,
  Comment,
  Share,
  Schedule,
  People,
  Star,
  AccessTime,
  LocalOffer,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';

const FeedItemCard = ({ item, onLike, onComment, onShare }) => {
  const getTypeIcon = (type) => {
    switch (type) {
      case 'challenge':
        return <EmojiEvents color="primary" />;
      case 'recipe':
        return <MenuBook color="secondary" />;
      case 'dining_memory':
        return <PhotoCamera color="info" />;
      case 'contest':
        return <LocalOffer color="warning" />;
      case 'post':
        return <Restaurant color="action" />;
      default:
        return <Restaurant color="action" />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'challenge':
        return 'primary';
      case 'recipe':
        return 'secondary';
      case 'dining_memory':
        return 'info';
      case 'contest':
        return 'warning';
      case 'post':
        return 'default';
      default:
        return 'default';
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy':
        return 'success';
      case 'medium':
        return 'warning';
      case 'hard':
        return 'error';
      default:
        return 'default';
    }
  };

  const renderChallengeContent = () => (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Chip label={item.category} size="small" />
        <Chip 
          label={item.difficulty} 
          size="small" 
          color={getDifficultyColor(item.difficulty)}
        />
      </Box>
      {item.rewards && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          🏆 Rewards: {item.rewards.points} points
          {item.rewards.badges && ` • ${item.rewards.badges.join(', ')}`}
        </Typography>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <People fontSize="small" />
          <Typography variant="caption">{item.participants} participants</Typography>
        </Box>
      </Box>
    </Box>
  );

  const renderRecipeContent = () => (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Chip label={item.cuisine} size="small" />
        <Chip 
          label={item.difficulty} 
          size="small" 
          color={getDifficultyColor(item.difficulty)}
        />
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <AccessTime fontSize="small" />
          <Typography variant="caption">{item.cookTime} mins</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Favorite fontSize="small" />
          <Typography variant="caption">{item.likes} likes</Typography>
        </Box>
      </Box>
    </Box>
  );

  const renderDiningMemoryContent = () => (
    <Box>
      {item.restaurant && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          📍 At {item.restaurant.name || item.restaurant}
        </Typography>
      )}
      {item.visitDate && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          📅 Visited on {new Date(item.visitDate).toLocaleDateString()}
        </Typography>
      )}
      {item.occasion && (
        <Chip label={item.occasion} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
      )}
      {item.mood && (
        <Chip label={`${item.mood} experience`} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
      )}
      {item.overallRating && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
          <Star fontSize="small" color="warning" />
          <Typography variant="caption">{item.overallRating}/5</Typography>
        </Box>
      )}
      {item.tags && item.tags.length > 0 && (
        <Box sx={{ display: 'flex', gap: 0.5, mb: 1, flexWrap: 'wrap' }}>
          {item.tags.slice(0, 3).map((tag, index) => (
            <Chip key={index} label={`#${tag}`} size="small" variant="outlined" />
          ))}
        </Box>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Favorite fontSize="small" />
        <Typography variant="caption">{item.likes} likes</Typography>
      </Box>
    </Box>
  );

  const renderContestContent = () => (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Chip label={item.category} size="small" />
      </Box>
      {item.prize && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          🎁 Prize: {item.prize}
        </Typography>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <People fontSize="small" />
          <Typography variant="caption">{item.participants} participants</Typography>
        </Box>
        {item.endDate && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Schedule fontSize="small" />
            <Typography variant="caption">
              Ends {formatDistanceToNow(new Date(item.endDate), { addSuffix: true })}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );

  const renderPostContent = () => (
    <Box>
      {item.postType && (
        <Chip label={item.postType.replace('_', ' ')} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
      )}
      {item.restaurant && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          📍 At {item.restaurant.name || item.restaurant}
        </Typography>
      )}
      {item.cuisine && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          🍽️ {item.cuisine} cuisine
        </Typography>
      )}
      {item.rating && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
          <Star fontSize="small" color="warning" />
          <Typography variant="caption">{item.rating}/5</Typography>
        </Box>
      )}
      {item.location && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          📍 {item.location.name}
        </Typography>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Favorite fontSize="small" />
          <Typography variant="caption">{item.likes} likes</Typography>
        </Box>
        {item.comments !== undefined && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Comment fontSize="small" />
            <Typography variant="caption">{item.comments} comments</Typography>
          </Box>
        )}
      </Box>
    </Box>
  );

  const renderTypeSpecificContent = () => {
    switch (item.type) {
      case 'challenge':
        return renderChallengeContent();
      case 'recipe':
        return renderRecipeContent();
      case 'dining_memory':
        return renderDiningMemoryContent();
      case 'contest':
        return renderContestContent();
      case 'post':
        return renderPostContent();
      default:
        return null;
    }
  };

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar 
            src={item.author?.profilePicture} 
            sx={{ mr: 2 }}
          >
            {item.author?.name?.charAt(0)}
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="subtitle2">
              {item.author?.name || 'Unknown User'}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" color="text.secondary">
                {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
              </Typography>
              <Chip 
                icon={getTypeIcon(item.type)}
                label={item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                size="small"
                color={getTypeColor(item.type)}
                variant="outlined"
              />
            </Box>
          </Box>
        </Box>

        {/* Title and Description */}
        <Typography variant="h6" gutterBottom>
          {item.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {item.description}
        </Typography>

        {/* Images */}
        {item.images && item.images.length > 0 && (
          <CardMedia
            component="img"
            height="200"
            image={item.images[0]}
            alt={item.title}
            sx={{ borderRadius: 1, mb: 2 }}
          />
        )}

        {/* Type-specific content */}
        {renderTypeSpecificContent()}
      </CardContent>

      <CardActions>
        <IconButton onClick={() => onLike && onLike(item._id)} size="small">
          <Favorite />
        </IconButton>
        <IconButton onClick={() => onComment && onComment(item._id)} size="small">
          <Comment />
        </IconButton>
        <IconButton onClick={() => onShare && onShare(item._id)} size="small">
          <Share />
        </IconButton>
        
        {item.type === 'challenge' && (
          <Button size="small" variant="outlined" sx={{ ml: 'auto' }}>
            Join Challenge
          </Button>
        )}
        {item.type === 'contest' && (
          <Button size="small" variant="outlined" sx={{ ml: 'auto' }}>
            Enter Contest
          </Button>
        )}
        {item.type === 'recipe' && (
          <Button size="small" variant="outlined" sx={{ ml: 'auto' }}>
            View Recipe
          </Button>
        )}
      </CardActions>
    </Card>
  );
};

export default FeedItemCard;
