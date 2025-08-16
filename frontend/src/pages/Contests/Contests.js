import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Typography,
  Button,
  Box,
  Chip,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Paper,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Tabs,
  Tab,
  Rating,
} from '@mui/material';
import {
  PhotoCamera,
  EmojiEvents,
  Schedule,
  People,
  Star,
  Upload,
  Visibility,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const Contests = () => {
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [contests, setContests] = useState([]);
  const [myEntries, setMyEntries] = useState([]);
  const [selectedContest, setSelectedContest] = useState(null);
  const [submitDialog, setSubmitDialog] = useState(false);
  const [entryForm, setEntryForm] = useState({
    title: '',
    description: '',
    images: [],
  });

  useEffect(() => {
    fetchContests();
    fetchMyEntries();
  }, []);

  const fetchContests = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/contests');
      setContests(response.data.contests);
    } catch (error) {
      console.error('Error fetching contests:', error);
    }
  };

  const fetchMyEntries = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/contests/my-entries');
      setMyEntries(response.data.entries);
    } catch (error) {
      console.error('Error fetching my entries:', error);
    }
  };

  const submitEntry = async () => {
    try {
      const entryData = {
        contestId: selectedContest._id,
        title: entryForm.title,
        description: entryForm.description,
        images: entryForm.images,
      };

      await axios.post('http://localhost:5001/api/contests/submit-entry', entryData);
      
      setSubmitDialog(false);
      setEntryForm({ title: '', description: '', images: [] });
      fetchMyEntries();
    } catch (error) {
      console.error('Error submitting entry:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'upcoming': return 'info';
      case 'ended': return 'default';
      case 'judging': return 'warning';
      default: return 'default';
    }
  };

  const ContestCard = ({ contest }) => {
    const hasEntered = myEntries.some(entry => entry.contestId === contest._id);
    const daysLeft = Math.ceil((new Date(contest.endDate) - new Date()) / (1000 * 60 * 60 * 24));
    const isActive = contest.status === 'active' && daysLeft > 0;

    return (
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <CardMedia
          component="img"
          height="200"
          image={contest.bannerImage || '/api/placeholder/400/200'}
          alt={contest.title}
        />
        <CardContent sx={{ flexGrow: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
            <Chip
              label={contest.status}
              color={getStatusColor(contest.status)}
              size="small"
            />
            <Chip
              label={contest.category}
              variant="outlined"
              size="small"
            />
          </Box>

          <Typography variant="h6" component="h2" gutterBottom>
            {contest.title}
          </Typography>

          <Typography variant="body2" color="text.secondary" paragraph>
            {contest.description}
          </Typography>

          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <Box display="flex" alignItems="center" gap={0.5}>
              <People fontSize="small" color="action" />
              <Typography variant="caption">
                {contest.entries?.length || 0} entries
              </Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={0.5}>
              <Schedule fontSize="small" color="action" />
              <Typography variant="caption">
                {isActive ? `${daysLeft} days left` : 'Ended'}
              </Typography>
            </Box>
          </Box>

          {contest.prizes && contest.prizes.length > 0 && (
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary" gutterBottom>
                Prizes:
              </Typography>
              <Box display="flex" flexWrap="wrap" gap={0.5}>
                {contest.prizes.slice(0, 2).map((prize, index) => (
                  <Chip
                    key={index}
                    icon={<EmojiEvents />}
                    label={`${index + 1}st: ${prize.description}`}
                    size="small"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Box>
          )}
        </CardContent>

        <CardActions>
          <Button
            size="small"
            onClick={() => {
              setSelectedContest(contest);
              // View contest details logic here
            }}
          >
            View Details
          </Button>
          {isActive && !hasEntered && (
            <Button
              size="small"
              variant="contained"
              startIcon={<PhotoCamera />}
              onClick={() => {
                setSelectedContest(contest);
                setSubmitDialog(true);
              }}
            >
              Enter Contest
            </Button>
          )}
          {hasEntered && (
            <Chip label="Entered" color="success" size="small" />
          )}
        </CardActions>
      </Card>
    );
  };

  const EntryCard = ({ entry }) => (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
          <Typography variant="h6" fontWeight="bold">
            {entry.title}
          </Typography>
          <Chip
            label={entry.status}
            color={entry.status === 'winner' ? 'success' : 'default'}
            size="small"
          />
        </Box>

        <Typography variant="body2" color="text.secondary" paragraph>
          {entry.description}
        </Typography>

        {entry.images && entry.images.length > 0 && (
          <Box display="flex" gap={1} mb={2}>
            {entry.images.slice(0, 3).map((image, index) => (
              <Box
                key={index}
                component="img"
                src={image}
                alt={`Entry ${index + 1}`}
                sx={{
                  width: 80,
                  height: 80,
                  objectFit: 'cover',
                  borderRadius: 1,
                }}
              />
            ))}
          </Box>
        )}

        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={2}>
            <Box display="flex" alignItems="center" gap={0.5}>
              <Star fontSize="small" color="warning" />
              <Typography variant="body2">
                {entry.votes || 0} votes
              </Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={0.5}>
              <Visibility fontSize="small" color="action" />
              <Typography variant="body2">
                {entry.views || 0} views
              </Typography>
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary">
            {formatDistanceToNow(new Date(entry.submittedAt), { addSuffix: true })}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Food Photo Contests
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Showcase your food photography skills and win amazing prizes
      </Typography>

      <Paper sx={{ mb: 4 }}>
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          variant="fullWidth"
        >
          <Tab label="Active Contests" />
          <Tab label="My Entries" />
          <Tab label="Past Winners" />
        </Tabs>
      </Paper>

      {/* Active Contests */}
      {tabValue === 0 && (
        <Grid container spacing={3}>
          {contests.map((contest) => (
            <Grid item xs={12} sm={6} md={4} key={contest._id}>
              <ContestCard contest={contest} />
            </Grid>
          ))}
          {contests.length === 0 && (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <EmojiEvents sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  No active contests
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Check back later for new contests
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
      )}

      {/* My Entries */}
      {tabValue === 1 && (
        <Box>
          {myEntries.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <PhotoCamera sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                No entries yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Enter a contest to showcase your food photography skills
              </Typography>
            </Paper>
          ) : (
            myEntries.map((entry) => (
              <EntryCard key={entry._id} entry={entry} />
            ))
          )}
        </Box>
      )}

      {/* Past Winners */}
      {tabValue === 2 && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            Past Winners
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Winners gallery coming soon...
          </Typography>
        </Paper>
      )}

      {/* Submit Entry Dialog */}
      <Dialog
        open={submitDialog}
        onClose={() => setSubmitDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Submit Entry: {selectedContest?.title}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Entry Title"
              value={entryForm.title}
              onChange={(e) => setEntryForm({ ...entryForm, title: e.target.value })}
              sx={{ mb: 2 }}
            />
            
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Description"
              placeholder="Tell us about your dish, ingredients, cooking process..."
              value={entryForm.description}
              onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })}
              sx={{ mb: 2 }}
            />

            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Upload Photos
              </Typography>
              <Button
                variant="outlined"
                startIcon={<Upload />}
                component="label"
              >
                Choose Photos
                <input
                  type="file"
                  hidden
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    // Handle file upload logic here
                    console.log('Files selected:', e.target.files);
                  }}
                />
              </Button>
              <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>
                Upload up to 5 high-quality photos of your dish
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSubmitDialog(false)}>
            Cancel
          </Button>
          <Button
            onClick={submitEntry}
            variant="contained"
            disabled={!entryForm.title || !entryForm.description}
          >
            Submit Entry
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Contests;
