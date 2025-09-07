import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Card,
  CardContent,
} from '@mui/material';
import {
  People,
  Restaurant,
  Verified,
  Block,
  CheckCircle,
  Cancel,
  TrendingUp,
  Report,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const AdminPanel = () => {
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [users, setUsers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [verificationDialog, setVerificationDialog] = useState({ open: false, user: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [usersRes, restaurantsRes, reportsRes, statsRes] = await Promise.all([
        axios.get('http://localhost:5001/api/admin/users', { headers }),
        axios.get('http://localhost:5001/api/admin/restaurants', { headers }),
        axios.get('http://localhost:5001/api/admin/reports', { headers }).catch(() => ({ data: { reports: [] } })),
        axios.get('http://localhost:5001/api/admin/stats', { headers }).catch(() => ({ data: { stats: {} } })),
      ]);

      setUsers(usersRes.data.users || []);
      setRestaurants(restaurantsRes.data.restaurants || []);
      setReports(reportsRes.data.reports || []);
      setStats(statsRes.data.stats || {});
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyUser = async (userId, isInfluencer = false) => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      await axios.post(`http://localhost:5001/api/admin/verify-user`, {
        userId,
        isInfluencer,
        verifiedBy: user._id,
      }, { headers });
      
      setUsers(users.map(u => 
        u._id === userId 
          ? { ...u, verified: true, isInfluencer }
          : u
      ));
      
      setVerificationDialog({ open: false, user: null });
    } catch (error) {
      console.error('Error verifying user:', error);
    }
  };

  const handleSuspendUser = async (userId) => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      await axios.post(`http://localhost:5001/api/admin/suspend-user`, { userId }, { headers });
      setUsers(users.map(u => 
        u._id === userId 
          ? { ...u, accountStatus: 'suspended' }
          : u
      ));
    } catch (error) {
      console.error('Error suspending user:', error);
    }
  };

  const handleVerifyRestaurant = async (restaurantId) => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      await axios.post(`http://localhost:5001/api/admin/verify-restaurant`, {
        restaurantId
      }, { headers });
      
      setRestaurants(restaurants.map(r => 
        r._id === restaurantId 
          ? { ...r, restaurantDetails: { ...r.restaurantDetails, verified: true } }
          : r
      ));
    } catch (error) {
      console.error('Error verifying restaurant:', error);
    }
  };

  const StatsCard = ({ title, value, icon, color = 'primary' }) => (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="textSecondary" gutterBottom>
              {title}
            </Typography>
            <Typography variant="h4" component="h2">
              {value}
            </Typography>
          </Box>
          <Box sx={{ color: `${color}.main` }}>
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  const UsersTab = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>User</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Followers</TableCell>
            <TableCell>Joined</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user._id}>
              <TableCell>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar src={user.profilePicture}>
                    {user.name?.charAt(0)}
                  </Avatar>
                  <Box>
                    <Typography variant="body2" fontWeight="bold">
                      {user.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {user.email}
                    </Typography>
                  </Box>
                </Box>
              </TableCell>
              <TableCell>
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip
                    label={user.userType}
                    color={user.userType === 'restaurant' ? 'secondary' : 'default'}
                    size="small"
                  />
                  {user.isInfluencer && (
                    <Verified fontSize="small" color="primary" />
                  )}
                </Box>
              </TableCell>
              <TableCell>
                <Chip
                  label={user.accountStatus}
                  color={
                    user.accountStatus === 'active' ? 'success' :
                    user.accountStatus === 'suspended' ? 'error' : 'warning'
                  }
                  size="small"
                />
              </TableCell>
              <TableCell>{user.followers?.length || 0}</TableCell>
              <TableCell>
                {new Date(user.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <Box display="flex" gap={1}>
                  {!user.verified && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="primary"
                      onClick={() => setVerificationDialog({ open: true, user })}
                    >
                      Verify
                    </Button>
                  )}
                  {user.accountStatus === 'active' && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      onClick={() => handleSuspendUser(user._id)}
                    >
                      Suspend
                    </Button>
                  )}
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const RestaurantsTab = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Restaurant</TableCell>
            <TableCell>Cuisine</TableCell>
            <TableCell>Verified</TableCell>
            <TableCell>Location</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {restaurants.map((restaurant) => (
            <TableRow key={restaurant._id}>
              <TableCell>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar src={restaurant.profilePicture}>
                    <Restaurant />
                  </Avatar>
                  <Box>
                    <Typography variant="body2" fontWeight="bold">
                      {restaurant.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {restaurant.email}
                    </Typography>
                  </Box>
                </Box>
              </TableCell>
              <TableCell>
                {restaurant.restaurantDetails?.cuisine?.slice(0, 2).map((cuisine, index) => (
                  <Chip key={index} label={cuisine} size="small" sx={{ mr: 0.5 }} />
                ))}
              </TableCell>
              <TableCell>
                {restaurant.restaurantDetails?.verified ? (
                  <Chip label="Verified" color="success" size="small" />
                ) : (
                  <Chip label="Pending" color="warning" size="small" />
                )}
              </TableCell>
              <TableCell>
                {restaurant.location?.city || 'Not specified'}
              </TableCell>
              <TableCell>
                {!restaurant.restaurantDetails?.verified ? (
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    onClick={() => handleVerifyRestaurant(restaurant._id)}
                  >
                    Verify
                  </Button>
                ) : (
                  <Chip label="Verified" color="success" size="small" />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Admin Panel
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Manage users, restaurants, and platform content
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Total Users"
            value={stats.totalUsers || 0}
            icon={<People sx={{ fontSize: 40 }} />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Restaurants"
            value={stats.totalRestaurants || 0}
            icon={<Restaurant sx={{ fontSize: 40 }} />}
            color="secondary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Influencers"
            value={stats.totalInfluencers || 0}
            icon={<Verified sx={{ fontSize: 40 }} />}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Reports"
            value={reports.length}
            icon={<Report sx={{ fontSize: 40 }} />}
            color="error"
          />
        </Grid>
      </Grid>

      {/* Main Content */}
      <Paper sx={{ p: 0 }}>
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          variant="fullWidth"
        >
          <Tab label="Users" />
          <Tab label="Restaurants" />
          <Tab label="Reports" />
          <Tab label="Analytics" />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {tabValue === 0 && <UsersTab />}
          {tabValue === 1 && <RestaurantsTab />}
          {tabValue === 2 && (
            <Typography variant="body1" textAlign="center" color="text.secondary">
              Reports management coming soon...
            </Typography>
          )}
          {tabValue === 3 && (
            <Typography variant="body1" textAlign="center" color="text.secondary">
              Analytics dashboard coming soon...
            </Typography>
          )}
        </Box>
      </Paper>

      {/* Verification Dialog */}
      <Dialog
        open={verificationDialog.open}
        onClose={() => setVerificationDialog({ open: false, user: null })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Verify User: {verificationDialog.user?.name}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" paragraph>
            Choose verification type for this user:
          </Typography>
          <Alert severity="info" sx={{ mb: 2 }}>
            Verified users get a verification badge. Influencers get additional privileges.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVerificationDialog({ open: false, user: null })}>
            Cancel
          </Button>
          <Button
            onClick={() => handleVerifyUser(verificationDialog.user?._id, false)}
            variant="outlined"
          >
            Verify User
          </Button>
          <Button
            onClick={() => handleVerifyUser(verificationDialog.user?._id, true)}
            variant="contained"
            color="primary"
          >
            Make Influencer
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminPanel;
