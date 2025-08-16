import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Avatar,
  Chip,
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
  IconButton,
  Tabs,
  Tab,
} from '@mui/material';
import {
  People,
  PersonAdd,
  Check,
  Close,
  Search,
  Restaurant,
  Verified,
  LocationOn,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const TasteBuddies = () => {
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [tasteBuddies, setTasteBuddies] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [profileDialog, setProfileDialog] = useState({ open: false, user: null });

  useEffect(() => {
    fetchTasteBuddies();
    fetchSuggestions();
    fetchRequests();
  }, []);

  const fetchTasteBuddies = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/users/taste-buddies');
      setTasteBuddies(response.data.tasteBuddies);
    } catch (error) {
      console.error('Error fetching taste buddies:', error);
    }
  };

  const fetchSuggestions = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/users/taste-buddy-suggestions');
      setSuggestions(response.data.suggestions);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    }
  };

  const fetchRequests = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/users/taste-buddy-requests');
      setRequests(response.data.requests);
    } catch (error) {
      console.error('Error fetching requests:', error);
    }
  };

  const searchUsers = async () => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await axios.get(`http://localhost:5001/api/users/search?q=${searchTerm}`);
      setSearchResults(response.data.users);
    } catch (error) {
      console.error('Error searching users:', error);
    }
  };

  const sendTasteBuddyRequest = async (userId) => {
    try {
      await axios.post(`http://localhost:5001/api/users/taste-buddy-request`, { userId });
      setSuggestions(suggestions.filter(s => s._id !== userId));
      setSearchResults(searchResults.filter(s => s._id !== userId));
    } catch (error) {
      console.error('Error sending request:', error);
    }
  };

  const respondToRequest = async (requestId, action) => {
    try {
      await axios.post(`http://localhost:5001/api/users/taste-buddy-request/respond`, {
        requestId,
        action,
      });
      
      if (action === 'accept') {
        fetchTasteBuddies();
      }
      fetchRequests();
    } catch (error) {
      console.error('Error responding to request:', error);
    }
  };

  const getCompatibilityScore = (otherUser) => {
    if (!user?.foodieProfile || !otherUser?.foodieProfile) return 0;
    
    const userPrefs = user.foodieProfile.cuisinePreferences || [];
    const otherPrefs = otherUser.foodieProfile.cuisinePreferences || [];
    
    const commonPrefs = userPrefs.filter(pref => otherPrefs.includes(pref));
    const totalPrefs = new Set([...userPrefs, ...otherPrefs]).size;
    
    return totalPrefs > 0 ? Math.round((commonPrefs.length / totalPrefs) * 100) : 0;
  };

  const UserCard = ({ userData, showCompatibility = false, actionButton = null }) => {
    const compatibility = showCompatibility ? getCompatibilityScore(userData) : 0;

    return (
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <Avatar
              src={userData.profilePicture}
              sx={{ width: 60, height: 60 }}
              onClick={() => setProfileDialog({ open: true, user: userData })}
              style={{ cursor: 'pointer' }}
            >
              {userData.name?.charAt(0)}
            </Avatar>
            <Box flex={1}>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography variant="h6" fontWeight="bold">
                  {userData.name}
                </Typography>
                {userData.isInfluencer && (
                  <Verified fontSize="small" color="primary" />
                )}
                {userData.userType === 'restaurant' && (
                  <Restaurant fontSize="small" color="secondary" />
                )}
              </Box>
              {userData.location?.city && (
                <Box display="flex" alignItems="center" gap={0.5} mt={0.5}>
                  <LocationOn fontSize="small" color="action" />
                  <Typography variant="body2" color="text.secondary">
                    {userData.location.city}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          {userData.bio && (
            <Typography variant="body2" color="text.secondary" paragraph>
              {userData.bio.length > 100 ? `${userData.bio.substring(0, 100)}...` : userData.bio}
            </Typography>
          )}

          {userData.foodieProfile?.cuisinePreferences && (
            <Box display="flex" flexWrap="wrap" gap={0.5} mb={2}>
              {userData.foodieProfile.cuisinePreferences.slice(0, 3).map((cuisine, index) => (
                <Chip key={index} label={cuisine} size="small" />
              ))}
              {userData.foodieProfile.cuisinePreferences.length > 3 && (
                <Chip label={`+${userData.foodieProfile.cuisinePreferences.length - 3} more`} size="small" variant="outlined" />
              )}
            </Box>
          )}

          {showCompatibility && (
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary">
                Taste Compatibility: {compatibility}%
              </Typography>
              <Box sx={{ width: '100%', bgcolor: 'grey.200', borderRadius: 1, height: 4, mt: 0.5 }}>
                <Box
                  sx={{
                    width: `${compatibility}%`,
                    bgcolor: compatibility > 70 ? 'success.main' : compatibility > 40 ? 'warning.main' : 'error.main',
                    height: '100%',
                    borderRadius: 1,
                  }}
                />
              </Box>
            </Box>
          )}

          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" color="text.secondary">
              {userData.followers?.length || 0} followers
            </Typography>
            {actionButton}
          </Box>
        </CardContent>
      </Card>
    );
  };

  const UserProfileDialog = ({ open, onClose, userData }) => {
    if (!userData) return null;

    return (
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar src={userData.profilePicture} sx={{ width: 60, height: 60 }}>
              {userData.name?.charAt(0)}
            </Avatar>
            <Box>
              <Typography variant="h6">{userData.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {userData.userType} • {userData.followers?.length || 0} followers
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent>
          {userData.bio && (
            <Typography variant="body1" paragraph>
              {userData.bio}
            </Typography>
          )}

          {userData.foodieProfile && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Food Preferences
              </Typography>
              
              {userData.foodieProfile.cuisinePreferences?.length > 0 && (
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Favorite Cuisines:
                  </Typography>
                  <Box display="flex" flexWrap="wrap" gap={0.5}>
                    {userData.foodieProfile.cuisinePreferences.map((cuisine, index) => (
                      <Chip key={index} label={cuisine} size="small" />
                    ))}
                  </Box>
                </Box>
              )}

              {userData.foodieProfile.dietaryPreferences?.length > 0 && (
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Dietary Preferences:
                  </Typography>
                  <Box display="flex" flexWrap="wrap" gap={0.5}>
                    {userData.foodieProfile.dietaryPreferences.map((pref, index) => (
                      <Chip key={index} label={pref} size="small" color="primary" />
                    ))}
                  </Box>
                </Box>
              )}

              {userData.foodieProfile.spiceLevel && (
                <Typography variant="body2" color="text.secondary">
                  Spice Level: {userData.foodieProfile.spiceLevel}
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Taste Buddies
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Find people who share your taste in food and dining experiences
      </Typography>

      <Paper sx={{ mb: 4 }}>
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          variant="fullWidth"
        >
          <Tab label="My Taste Buddies" />
          <Tab label="Suggestions" />
          <Tab label="Requests" />
          <Tab label="Search" />
        </Tabs>
      </Paper>

      {/* My Taste Buddies */}
      {tabValue === 0 && (
        <Grid container spacing={3}>
          {tasteBuddies.map((buddy) => (
            <Grid item xs={12} sm={6} md={4} key={buddy._id}>
              <UserCard userData={buddy} />
            </Grid>
          ))}
          {tasteBuddies.length === 0 && (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <People sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  No taste buddies yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Check out suggestions or search for people with similar tastes
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
      )}

      {/* Suggestions */}
      {tabValue === 1 && (
        <Grid container spacing={3}>
          {suggestions.map((suggestion) => (
            <Grid item xs={12} sm={6} md={4} key={suggestion._id}>
              <UserCard
                userData={suggestion}
                showCompatibility
                actionButton={
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<PersonAdd />}
                    onClick={() => sendTasteBuddyRequest(suggestion._id)}
                  >
                    Send Request
                  </Button>
                }
              />
            </Grid>
          ))}
          {suggestions.length === 0 && (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <People sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  No suggestions available
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Try updating your food preferences to get better matches
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
      )}

      {/* Requests */}
      {tabValue === 2 && (
        <Box>
          {requests.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <People sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                No pending requests
              </Typography>
              <Typography variant="body2" color="text.secondary">
                When someone sends you a taste buddy request, it will appear here
              </Typography>
            </Paper>
          ) : (
            <List>
              {requests.map((request) => (
                <ListItem key={request._id} sx={{ mb: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
                  <ListItemAvatar>
                    <Avatar src={request.from.profilePicture}>
                      {request.from.name?.charAt(0)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={request.from.name}
                    secondary={`Wants to be your taste buddy • ${new Date(request.createdAt).toLocaleDateString()}`}
                  />
                  <Box display="flex" gap={1}>
                    <IconButton
                      color="success"
                      onClick={() => respondToRequest(request._id, 'accept')}
                    >
                      <Check />
                    </IconButton>
                    <IconButton
                      color="error"
                      onClick={() => respondToRequest(request._id, 'decline')}
                    >
                      <Close />
                    </IconButton>
                  </Box>
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      )}

      {/* Search */}
      {tabValue === 3 && (
        <Box>
          <Box display="flex" gap={2} mb={3}>
            <TextField
              fullWidth
              placeholder="Search for users by name or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchUsers()}
            />
            <Button variant="contained" onClick={searchUsers} startIcon={<Search />}>
              Search
            </Button>
          </Box>

          <Grid container spacing={3}>
            {searchResults.map((result) => (
              <Grid item xs={12} sm={6} md={4} key={result._id}>
                <UserCard
                  userData={result}
                  showCompatibility
                  actionButton={
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<PersonAdd />}
                      onClick={() => sendTasteBuddyRequest(result._id)}
                    >
                      Send Request
                    </Button>
                  }
                />
              </Grid>
            ))}
          </Grid>

          {searchTerm && searchResults.length === 0 && (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" gutterBottom>
                No users found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Try searching with different keywords
              </Typography>
            </Paper>
          )}
        </Box>
      )}

      {/* User Profile Dialog */}
      <UserProfileDialog
        open={profileDialog.open}
        onClose={() => setProfileDialog({ open: false, user: null })}
        userData={profileDialog.user}
      />
    </Container>
  );
};

export default TasteBuddies;
