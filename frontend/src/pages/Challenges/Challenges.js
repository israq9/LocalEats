import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Box,
  Chip,
  LinearProgress,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Tabs,
  Tab,
  Paper,
} from '@mui/material';
import {
  EmojiEvents,
  Schedule,
  People,
  Star,
  CheckCircle,
  PlayArrow,
  Leaderboard,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const Challenges = () => {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState([]);
  const [myChallenges, setMyChallenges] = useState([]);
  const [tabValue, setTabValue] = useState(0);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [detailsDialog, setDetailsDialog] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChallenges();
    fetchMyChallenges();
  }, []);

  const fetchChallenges = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/challenges');
      setChallenges(response.data.challenges);
    } catch (error) {
      console.error('Error fetching challenges:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyChallenges = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/challenges/my-challenges');
      setMyChallenges(response.data.challenges);
    } catch (error) {
      console.error('Error fetching my challenges:', error);
    }
  };

  const joinChallenge = async (challengeId) => {
    try {
      await axios.post(`http://localhost:5001/api/challenges/${challengeId}/join`);
      fetchChallenges();
      fetchMyChallenges();
      setDetailsDialog(false);
    } catch (error) {
      console.error('Error joining challenge:', error);
    }
  };

  const getChallengeProgress = (challenge) => {
    const userParticipation = challenge.participants?.find(p => p.user === user._id);
    if (!userParticipation) return 0;
    
    const completedRequirements = userParticipation.progress?.filter(p => p.completed).length || 0;
    const totalRequirements = challenge.requirements?.length || 1;
    
    return (completedRequirements / totalRequirements) * 100;
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 'success';
      case 'medium': return 'warning';
      case 'hard': return 'error';
      default: return 'default';
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'cuisine-explorer': 'primary',
      'healthy-eating': 'success',
      'local-discovery': 'secondary',
      'social-dining': 'info',
      'cooking': 'warning',
      'review-master': 'error',
    };
    return colors[category] || 'default';
  };

  const ChallengeCard = ({ challenge, showProgress = false }) => {
    const isParticipating = challenge.participants?.some(p => p.user === user._id);
    const progress = showProgress ? getChallengeProgress(challenge) : 0;
    const daysLeft = Math.ceil((new Date(challenge.duration.endDate) - new Date()) / (1000 * 60 * 60 * 24));

    return (
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <CardContent sx={{ flexGrow: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
            <Chip
              label={challenge.category.replace('-', ' ')}
              color={getCategoryColor(challenge.category)}
              size="small"
            />
            <Chip
              label={challenge.difficulty}
              color={getDifficultyColor(challenge.difficulty)}
              size="small"
            />
          </Box>

          <Typography variant="h6" component="h2" gutterBottom>
            {challenge.title}
          </Typography>

          <Typography variant="body2" color="text.secondary" paragraph>
            {challenge.description}
          </Typography>

          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <Box display="flex" alignItems="center" gap={0.5}>
              <People fontSize="small" color="action" />
              <Typography variant="caption">
                {challenge.participants?.length || 0} participants
              </Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={0.5}>
              <Schedule fontSize="small" color="action" />
              <Typography variant="caption">
                {daysLeft > 0 ? `${daysLeft} days left` : 'Ended'}
              </Typography>
            </Box>
          </Box>

          {challenge.rewards && (
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary">
                Rewards:
              </Typography>
              <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                {challenge.rewards.points > 0 && (
                  <Chip
                    icon={<Star />}
                    label={`${challenge.rewards.points} points`}
                    size="small"
                    variant="outlined"
                  />
                )}
                {challenge.rewards.badge && (
                  <Chip
                    icon={<EmojiEvents />}
                    label={challenge.rewards.badge}
                    size="small"
                    variant="outlined"
                  />
                )}
              </Box>
            </Box>
          )}

          {showProgress && isParticipating && (
            <Box mb={2}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="caption" color="text.secondary">
                  Progress
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {Math.round(progress)}%
                </Typography>
              </Box>
              <LinearProgress variant="determinate" value={progress} />
            </Box>
          )}
        </CardContent>

        <CardActions>
          <Button
            size="small"
            onClick={() => {
              setSelectedChallenge(challenge);
              setDetailsDialog(true);
            }}
          >
            View Details
          </Button>
          {!isParticipating && daysLeft > 0 && (
            <Button
              size="small"
              variant="contained"
              startIcon={<PlayArrow />}
              onClick={() => joinChallenge(challenge._id)}
            >
              Join
            </Button>
          )}
        </CardActions>
      </Card>
    );
  };

  const ChallengeDetails = ({ challenge }) => {
    if (!challenge) return null;

    const userParticipation = challenge.participants?.find(p => p.user === user._id);

    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          {challenge.title}
        </Typography>
        
        <Typography variant="body2" paragraph>
          {challenge.description}
        </Typography>

        <Box display="flex" gap={1} mb={3}>
          <Chip label={challenge.category.replace('-', ' ')} color={getCategoryColor(challenge.category)} size="small" />
          <Chip label={challenge.difficulty} color={getDifficultyColor(challenge.difficulty)} size="small" />
          <Chip label={challenge.challengeType} size="small" />
        </Box>

        <Typography variant="subtitle1" gutterBottom>
          Requirements:
        </Typography>
        <List dense>
          {challenge.requirements?.map((req, index) => (
            <ListItem key={index}>
              <ListItemAvatar>
                <Avatar sx={{ width: 24, height: 24 }}>
                  {userParticipation?.progress?.[index]?.completed ? (
                    <CheckCircle color="success" fontSize="small" />
                  ) : (
                    <Typography variant="caption">{index + 1}</Typography>
                  )}
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={`${req.type.replace('-', ' ')}: ${req.target}`}
                secondary={req.count > 1 ? `Complete ${req.count} times` : undefined}
              />
            </ListItem>
          ))}
        </List>

        {challenge.leaderboard?.length > 0 && (
          <Box mt={3}>
            <Typography variant="subtitle1" gutterBottom>
              <Leaderboard sx={{ mr: 1 }} />
              Leaderboard:
            </Typography>
            <List dense>
              {challenge.leaderboard.slice(0, 5).map((entry, index) => (
                <ListItem key={index}>
                  <ListItemAvatar>
                    <Avatar sx={{ width: 24, height: 24, bgcolor: index < 3 ? 'gold' : 'grey.300' }}>
                      {index + 1}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={entry.user?.name}
                    secondary={`${entry.score} points`}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Foodie Challenges
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Take on exciting food challenges and earn rewards
      </Typography>

      <Paper sx={{ mb: 4 }}>
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          variant="fullWidth"
        >
          <Tab label="Available Challenges" />
          <Tab label="My Challenges" />
        </Tabs>
      </Paper>

      <Grid container spacing={3}>
        {tabValue === 0 && (
          <>
            {challenges.map((challenge) => (
              <Grid item xs={12} sm={6} md={4} key={challenge._id}>
                <ChallengeCard challenge={challenge} />
              </Grid>
            ))}
            {challenges.length === 0 && (
              <Grid item xs={12}>
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                  <EmojiEvents sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" gutterBottom>
                    No challenges available
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Check back later for new challenges
                  </Typography>
                </Paper>
              </Grid>
            )}
          </>
        )}

        {tabValue === 1 && (
          <>
            {myChallenges.map((challenge) => (
              <Grid item xs={12} sm={6} md={4} key={challenge._id}>
                <ChallengeCard challenge={challenge} showProgress />
              </Grid>
            ))}
            {myChallenges.length === 0 && (
              <Grid item xs={12}>
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                  <EmojiEvents sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" gutterBottom>
                    No active challenges
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Join a challenge to start earning rewards
                  </Typography>
                </Paper>
              </Grid>
            )}
          </>
        )}
      </Grid>

      {/* Challenge Details Dialog */}
      <Dialog
        open={detailsDialog}
        onClose={() => setDetailsDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Challenge Details</DialogTitle>
        <DialogContent>
          <ChallengeDetails challenge={selectedChallenge} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialog(false)}>
            Close
          </Button>
          {selectedChallenge && !selectedChallenge.participants?.some(p => p.user === user._id) && (
            <Button
              variant="contained"
              onClick={() => joinChallenge(selectedChallenge._id)}
            >
              Join Challenge
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Challenges;
