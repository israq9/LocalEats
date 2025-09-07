import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Avatar,
  Paper
} from '@mui/material';
import {
  Restaurant,
  Schedule,
  People,
  CheckCircle,
  Cancel,
  Edit,
  Delete,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useSearchParams } from 'react-router-dom';

const Bookings = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [newBookingDialog, setNewBookingDialog] = useState(false);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    restaurant: searchParams.get('restaurant') || '',
    date: dayjs().add(1, 'day'),
    time: dayjs().hour(19).minute(0),
    partySize: 2,
    occasion: '',
    specialRequests: '',
    allergyInfo: [],
  });
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const steps = ['Select Restaurant', 'Choose Date & Time', 'Party Details', 'Confirm'];

  useEffect(() => {
    fetchBookings();
    fetchRestaurants();
  }, []);

  useEffect(() => {
    if (searchParams.get('restaurant')) {
      setNewBookingDialog(true);
    }
  }, [searchParams]);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/bookings/my-bookings');
      setBookings(response.data.bookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRestaurants = async () => {
    try {
      console.log('Fetching restaurants from API...');
      const response = await axios.get('http://localhost:5001/api/restaurants');
      console.log('Restaurant API response:', response.data);
      console.log('Number of restaurants:', response.data.length);
      setRestaurants(response.data);
    } catch (error) {
      console.error('Error fetching restaurants:', error);
      console.error('Error details:', error.response?.data);
    }
  };

  const handleBookingSubmit = async () => {
    setSubmitting(true);
    setError(null);
    
    try {
      // Ensure consistent date/time formatting
      let formattedDate;
      let formattedTime;

      if (typeof bookingForm.date === 'string') {
        formattedDate = new Date(bookingForm.date);
      } else if (bookingForm.date && bookingForm.date.toDate) {
        formattedDate = bookingForm.date.toDate();
      } else {
        formattedDate = new Date(bookingForm.date);
      }

      if (typeof bookingForm.time === 'string') {
        formattedTime = bookingForm.time;
      } else if (bookingForm.time && bookingForm.time.format) {
        formattedTime = bookingForm.time.format('HH:mm');
      } else {
        formattedTime = bookingForm.time;
      }

      const bookingData = {
        restaurant: bookingForm.restaurant,
        bookingDetails: {
          date: formattedDate,
          time: formattedTime,
          partySize: parseInt(bookingForm.partySize),
          occasion: bookingForm.occasion,
          specialRequests: bookingForm.specialRequests,
        },
        contactInfo: {
          name: user.name,
          phone: user.phone || 'Not provided',
          email: user.email,
        },
        allergyInfo: bookingForm.allergyInfo || [],
      };

      const response = await axios.post('http://localhost:5001/api/bookings', bookingData);
      setBookings([response.data.booking, ...bookings]);
      setNewBookingDialog(false);
      setActiveStep(0);
      resetBookingForm();
    } catch (error) {
      console.error('Error creating booking:', error);
      const errorMessage = error.response?.data?.message || 'Failed to create booking. Please try again.';
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const resetBookingForm = () => {
    setBookingForm({
      restaurant: '',
      date: dayjs().add(1, 'day'),
      time: dayjs().hour(19).minute(0),
      partySize: 2,
      occasion: '',
      specialRequests: '',
      allergyInfo: [],
    });
    setError(null);
    setSubmitting(false);
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await axios.put(`http://localhost:5001/api/bookings/${bookingId}/cancel`);
      setBookings(bookings.map(booking => 
        booking._id === bookingId 
          ? { ...booking, status: 'cancelled' }
          : booking
      ));
    } catch (error) {
      console.error('Error cancelling booking:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'pending': return 'warning';
      case 'cancelled': return 'error';
      case 'completed': return 'info';
      default: return 'default';
    }
  };

  const BookingCard = ({ booking }) => (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar src={booking.restaurant?.profilePicture}>
              <Restaurant />
            </Avatar>
            <Box>
              <Typography variant="h6" fontWeight="bold">
                {booking.restaurant?.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Booking #{booking.confirmationCode}
              </Typography>
            </Box>
          </Box>
          <Chip
            label={booking.status}
            color={getStatusColor(booking.status)}
            size="small"
          />
        </Box>

        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6}>
            <Box display="flex" alignItems="center" gap={1}>
              <Schedule fontSize="small" color="action" />
              <Typography variant="body2">
                {dayjs(booking.bookingDetails.date).format('MMM DD, YYYY')} at {booking.bookingDetails.time}
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box display="flex" alignItems="center" gap={1}>
              <People fontSize="small" color="action" />
              <Typography variant="body2">
                {booking.bookingDetails.partySize} guests
              </Typography>
            </Box>
          </Grid>
        </Grid>

        {booking.bookingDetails.occasion && (
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Occasion: {booking.bookingDetails.occasion}
          </Typography>
        )}

        {booking.bookingDetails.specialRequests && (
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Special Requests: {booking.bookingDetails.specialRequests}
          </Typography>
        )}

        <Box display="flex" gap={1} mt={2}>
          {booking.status === 'pending' && (
            <Button
              size="small"
              variant="outlined"
              color="error"
              onClick={() => handleCancelBooking(booking._id)}
            >
              Cancel
            </Button>
          )}
          {booking.status === 'completed' && !booking.review && (
            <Button size="small" variant="outlined" color="primary">
              Write Review
            </Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );

  const renderBookingStep = () => {
    switch (activeStep) {
      case 0:
        return (
          <FormControl fullWidth>
            <InputLabel>Select Restaurant</InputLabel>
            <Select
              value={bookingForm.restaurant}
              label="Select Restaurant"
              onChange={(e) => {
                setBookingForm({ ...bookingForm, restaurant: e.target.value });
                setSelectedRestaurant(restaurants.find(r => r._id === e.target.value));
              }}
            >
              {restaurants.length === 0 ? (
                <MenuItem disabled>
                  No restaurants available
                </MenuItem>
              ) : (
                restaurants.map((restaurant) => {
                  console.log('Rendering restaurant:', restaurant.name, restaurant._id);
                  return (
                    <MenuItem key={restaurant._id} value={restaurant._id}>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Avatar src={restaurant.profilePicture} sx={{ width: 24, height: 24 }}>
                          <Restaurant />
                        </Avatar>
                        {restaurant.name}
                      </Box>
                    </MenuItem>
                  );
                })
              )}
            </Select>
          </FormControl>
        );

      case 1:
        return (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Date"
                  type="date"
                  value={typeof bookingForm.date === 'string' ? bookingForm.date : bookingForm.date.format('YYYY-MM-DD')}
                  onChange={(e) => setBookingForm({...bookingForm, date: e.target.value})}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Time"
                  type="time"
                  value={typeof bookingForm.time === 'string' ? bookingForm.time : bookingForm.time.format('HH:mm')}
                  onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
        );

      case 2:
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="number"
                label="Party Size"
                value={bookingForm.partySize}
                onChange={(e) => setBookingForm({ ...bookingForm, partySize: parseInt(e.target.value) })}
                inputProps={{ min: 1, max: 20 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Occasion</InputLabel>
                <Select
                  value={bookingForm.occasion}
                  label="Occasion"
                  onChange={(e) => setBookingForm({ ...bookingForm, occasion: e.target.value })}
                >
                  <MenuItem value="">None</MenuItem>
                  <MenuItem value="birthday">Birthday</MenuItem>
                  <MenuItem value="anniversary">Anniversary</MenuItem>
                  <MenuItem value="business">Business</MenuItem>
                  <MenuItem value="date">Date</MenuItem>
                  <MenuItem value="family">Family</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Special Requests"
                value={bookingForm.specialRequests}
                onChange={(e) => setBookingForm({ ...bookingForm, specialRequests: e.target.value })}
                placeholder="Any special requests or dietary requirements..."
              />
            </Grid>
          </Grid>
        );

      case 3:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Booking Summary
            </Typography>
            <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
              <Typography variant="body1" gutterBottom>
                <strong>Restaurant:</strong> {selectedRestaurant?.name}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Date & Time:</strong> {typeof bookingForm.date === 'string' ? dayjs(bookingForm.date).format('MMM DD, YYYY') : bookingForm.date.format('MMM DD, YYYY')} at {typeof bookingForm.time === 'string' ? bookingForm.time : bookingForm.time.format('HH:mm')}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Party Size:</strong> {bookingForm.partySize} guests
              </Typography>
              {bookingForm.occasion && (
                <Typography variant="body1" gutterBottom>
                  <strong>Occasion:</strong> {bookingForm.occasion}
                </Typography>
              )}
              {bookingForm.specialRequests && (
                <Typography variant="body1" gutterBottom>
                  <strong>Special Requests:</strong> {bookingForm.specialRequests}
                </Typography>
              )}
            </Paper>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h3" component="h1" gutterBottom>
            My Bookings
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage your restaurant reservations
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Schedule />}
          onClick={() => setNewBookingDialog(true)}
        >
          New Booking
        </Button>
      </Box>

      {/* Bookings List */}
      <Grid container spacing={3}>
        <Grid item xs={12}>
          {bookings.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Schedule sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                No bookings yet
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Start by booking a table at your favorite restaurant
              </Typography>
              <Button
                variant="contained"
                onClick={() => setNewBookingDialog(true)}
              >
                Make Your First Booking
              </Button>
            </Paper>
          ) : (
            bookings.map((booking) => (
              <BookingCard key={booking._id} booking={booking} />
            ))
          )}
        </Grid>
      </Grid>

      {/* New Booking Dialog */}
      <Dialog
        open={newBookingDialog}
        onClose={() => {
          setNewBookingDialog(false);
          setActiveStep(0);
          resetBookingForm();
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Make a Reservation
        </DialogTitle>
        <DialogContent>
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box sx={{ mt: 2 }}>
            {renderBookingStep()}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setNewBookingDialog(false);
              setActiveStep(0);
              resetBookingForm();
            }}
          >
            Cancel
          </Button>
          <Button
            disabled={activeStep === 0}
            onClick={() => setActiveStep(activeStep - 1)}
          >
            Back
          </Button>
          {activeStep === steps.length - 1 ? (
            <Button
              variant="contained"
              onClick={handleBookingSubmit}
              disabled={submitting}
            >
              {submitting ? 'Creating Booking...' : 'Confirm Booking'}
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={() => setActiveStep(activeStep + 1)}
              disabled={
                (activeStep === 0 && !bookingForm.restaurant) ||
                (activeStep === 1 && (!bookingForm.date || !bookingForm.time))
              }
            >
              Next
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Bookings;
