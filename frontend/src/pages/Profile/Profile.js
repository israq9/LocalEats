import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Avatar,
  Typography,
  Button,
  Box,
  Tabs,
  Tab,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
} from '@mui/material';
import {
  Edit,
  LocationOn,
  Restaurant,
  Verified,
  Phone,
  Email,
  Language,
} from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import PostCard from '../../components/Feed/PostCard';

const Profile = () => {
  const { id } = useParams();
  const { user: currentUser, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editData, setEditData] = useState({});
  const [following, setFollowing] = useState(false);

  const isOwnProfile = !id || id === currentUser?._id;
  const profileUserId = id || currentUser?._id;

  useEffect(() => {
    if (profileUserId) {
      fetchProfile();
      fetchUserPosts();
    }
  }, [profileUserId]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`http://localhost:5001/api/users/${profileUserId}`);
      setProfile(response.data.user);
      setFollowing(response.data.user.followers?.includes(currentUser?._id));
      if (isOwnProfile) {
        setEditData(response.data.user);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPosts = async () => {
    try {
      const response = await axios.get(`http://localhost:5001/api/posts/user/${profileUserId}`);
      setPosts(response.data.posts);
    } catch (error) {
      console.error('Error fetching user posts:', error);
    }
  };

  const handleFollow = async () => {
    try {
      await axios.post(`http://localhost:5001/api/users/${profileUserId}/follow`);
      setFollowing(!following);
      setProfile(prev => ({
        ...prev,
        followers: following 
          ? prev.followers.filter(id => id !== currentUser._id)
          : [...prev.followers, currentUser._id]
      }));
    } catch (error) {
      console.error('Error following user:', error);
    }
  };

  const handleEditProfile = async () => {
    try {
      const response = await axios.put(`http://localhost:5001/api/users/profile`, editData);
      setProfile(response.data.user);
      updateUser(response.data.user);
      setEditDialogOpen(false);
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!profile) {
    return (
      <Container>
        <Typography variant="h6" textAlign="center" mt={4}>
          Profile not found
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Grid container spacing={3}>
        {/* Profile Header */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" alignItems="center" gap={3}>
              <Avatar
                src={profile.profilePicture}
                sx={{ width: 120, height: 120 }}
              >
                {profile.name?.charAt(0)}
              </Avatar>
              
              <Box flex={1}>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Typography variant="h4" fontWeight="bold">
                    {profile.name}
                  </Typography>
                  {profile.isInfluencer && (
                    <Verified color="primary" />
                  )}
                  {profile.userType === 'restaurant' && (
                    <Restaurant color="secondary" />
                  )}
                </Box>

                <Box display="flex" gap={3} mb={2}>
                  <Typography variant="body1">
                    <strong>{posts.length}</strong> posts
                  </Typography>
                  <Typography variant="body1">
                    <strong>{profile.followers?.length || 0}</strong> followers
                  </Typography>
                  <Typography variant="body1">
                    <strong>{profile.following?.length || 0}</strong> following
                  </Typography>
                </Box>

                {profile.bio && (
                  <Typography variant="body1" paragraph>
                    {profile.bio}
                  </Typography>
                )}

                <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                  {profile.location?.city && (
                    <Chip
                      icon={<LocationOn />}
                      label={profile.location.city}
                      variant="outlined"
                      size="small"
                    />
                  )}
                  {profile.phone && (
                    <Chip
                      icon={<Phone />}
                      label={profile.phone}
                      variant="outlined"
                      size="small"
                    />
                  )}
                  {profile.website && (
                    <Chip
                      icon={<Language />}
                      label="Website"
                      variant="outlined"
                      size="small"
                    />
                  )}
                </Box>

                {/* User Type Specific Info */}
                {profile.userType === 'restaurant' && profile.restaurantDetails && (
                  <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                    {profile.restaurantDetails.cuisine?.map((cuisine, index) => (
                      <Chip key={index} label={cuisine} color="secondary" size="small" />
                    ))}
                    {profile.restaurantDetails.priceRange && (
                      <Chip label={profile.restaurantDetails.priceRange} variant="outlined" size="small" />
                    )}
                  </Box>
                )}

                {profile.userType === 'foodie' && profile.foodieProfile && (
                  <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                    {profile.foodieProfile.dietaryPreferences?.map((pref, index) => (
                      <Chip key={index} label={pref} color="primary" size="small" />
                    ))}
                    <Chip 
                      label={`Level ${profile.foodieProfile.foodieLevel || 1}`} 
                      variant="outlined" 
                      size="small" 
                    />
                  </Box>
                )}

                <Box display="flex" gap={2}>
                  {isOwnProfile ? (
                    <Button
                      variant="outlined"
                      startIcon={<Edit />}
                      onClick={() => setEditDialogOpen(true)}
                    >
                      Edit Profile
                    </Button>
                  ) : (
                    <Button
                      variant={following ? "outlined" : "contained"}
                      onClick={handleFollow}
                    >
                      {following ? 'Unfollow' : 'Follow'}
                    </Button>
                  )}
                </Box>
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* Profile Content */}
        <Grid item xs={12}>
          <Paper sx={{ p: 0 }}>
            <Tabs
              value={tabValue}
              onChange={(e, newValue) => setTabValue(newValue)}
              variant="fullWidth"
            >
              <Tab label="Posts" />
              <Tab label="About" />
              {profile.userType === 'restaurant' && <Tab label="Menu" />}
              {profile.userType === 'foodie' && <Tab label="Reviews" />}
            </Tabs>

            <Box sx={{ p: 3 }}>
              {tabValue === 0 && (
                <Box>
                  {posts.length === 0 ? (
                    <Typography variant="body1" textAlign="center" color="text.secondary">
                      No posts yet
                    </Typography>
                  ) : (
                    posts.map((post) => (
                      <PostCard
                        key={post._id}
                        post={post}
                        onUpdate={(updatedPost) => {
                          setPosts(posts.map(p => p._id === updatedPost._id ? updatedPost : p));
                        }}
                        onDelete={(postId) => {
                          setPosts(posts.filter(p => p._id !== postId));
                        }}
                      />
                    ))
                  )}
                </Box>
              )}

              {tabValue === 1 && (
                <Box>
                  <Typography variant="h6" gutterBottom>About</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Email
                      </Typography>
                      <Typography variant="body1" gutterBottom>
                        {profile.email}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Member Since
                      </Typography>
                      <Typography variant="body1" gutterBottom>
                        {new Date(profile.createdAt).toLocaleDateString()}
                      </Typography>
                    </Grid>
                    {profile.userType === 'foodie' && profile.foodieProfile?.allergies?.length > 0 && (
                      <Grid item xs={12}>
                        <Typography variant="subtitle2" color="text.secondary">
                          Allergies
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={1}>
                          {profile.foodieProfile.allergies.map((allergy, index) => (
                            <Chip key={index} label={allergy} color="warning" size="small" />
                          ))}
                        </Box>
                      </Grid>
                    )}
                  </Grid>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Edit Profile Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Profile</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Name"
                value={editData.name || ''}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Bio"
                multiline
                rows={3}
                value={editData.bio || ''}
                onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Phone"
                value={editData.phone || ''}
                onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Website"
                value={editData.website || ''}
                onChange={(e) => setEditData({ ...editData, website: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleEditProfile} variant="contained">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Profile;
