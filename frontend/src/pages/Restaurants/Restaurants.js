import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Typography,
  Button,
  Box,
  TextField,
  InputAdornment,
  Chip,
  Rating,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  Search,
  LocationOn,
  Phone,
  Schedule,
  Bookmark,
  BookmarkBorder,
  Restaurant as RestaurantIcon,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const Restaurants = () => {
  const { user, isAuthenticated } = useAuth();
  const [restaurants, setRestaurants] = useState([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [cuisineFilter, setCuisineFilter] = useState('');
  const [priceFilter, setPriceFilter] = useState('');
  const [bookingDialog, setBookingDialog] = useState({ open: false, restaurant: null });
  const [savedRestaurants, setSavedRestaurants] = useState([]);

  const cuisines = ['Italian', 'Chinese', 'Japanese', 'Mexican', 'Indian', 'Thai', 'American', 'Mediterranean'];
  const priceRanges = ['$', '$$', '$$$', '$$$$'];

  useEffect(() => {
    fetchRestaurants();
    if (isAuthenticated) {
      fetchSavedRestaurants();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    filterRestaurants();
  }, [restaurants, searchTerm, cuisineFilter, priceFilter]);

  const fetchRestaurants = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/users/restaurants');
      setRestaurants(response.data.restaurants);
    } catch (error) {
      console.error('Error fetching restaurants:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedRestaurants = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/users/saved-restaurants');
      setSavedRestaurants(response.data.savedRestaurants);
    } catch (error) {
      console.error('Error fetching saved restaurants:', error);
    }
  };

  const filterRestaurants = () => {
    let filtered = restaurants;

    if (searchTerm) {
      filtered = filtered.filter(restaurant =>
        restaurant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        restaurant.location?.city?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (cuisineFilter) {
      filtered = filtered.filter(restaurant =>
        restaurant.restaurantDetails?.cuisine?.includes(cuisineFilter)
      );
    }

    if (priceFilter) {
      filtered = filtered.filter(restaurant =>
        restaurant.restaurantDetails?.priceRange === priceFilter
      );
    }

    setFilteredRestaurants(filtered);
  };

  const handleSaveRestaurant = async (restaurantId) => {
    if (!isAuthenticated) return;

    try {
      const isSaved = savedRestaurants.includes(restaurantId);
      if (isSaved) {
        await axios.delete(`http://localhost:5001/api/users/saved-restaurants/${restaurantId}`);
        setSavedRestaurants(savedRestaurants.filter(id => id !== restaurantId));
      } else {
        await axios.post(`http://localhost:5001/api/users/saved-restaurants/${restaurantId}`);
        setSavedRestaurants([...savedRestaurants, restaurantId]);
      }
    } catch (error) {
      console.error('Error saving restaurant:', error);
    }
  };

  const handleBookTable = (restaurant) => {
    if (!isAuthenticated) {
      alert('Please login to book a table');
      return;
    }
    setBookingDialog({ open: true, restaurant });
  };

  const RestaurantCard = ({ restaurant }) => {
    const isSaved = savedRestaurants.includes(restaurant._id);
    const averageRating = 4.2; // This would come from reviews in a real app

    return (
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <CardMedia
          component="img"
          height="200"
          image={restaurant.profilePicture || '/api/placeholder/400/200'}
          alt={restaurant.name}
        />
        <CardContent sx={{ flexGrow: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="start" mb={1}>
            <Typography variant="h6" component="h2" fontWeight="bold">
              {restaurant.name}
            </Typography>
            {isAuthenticated && (
              <IconButton
                onClick={() => handleSaveRestaurant(restaurant._id)}
                color={isSaved ? 'primary' : 'default'}
              >
                {isSaved ? <Bookmark /> : <BookmarkBorder />}
              </IconButton>
            )}
          </Box>

          <Box display="flex" alignItems="center" gap={1} mb={1}>
            <Rating value={averageRating} precision={0.1} readOnly size="small" />
            <Typography variant="body2" color="text.secondary">
              ({averageRating}) • 120 reviews
            </Typography>
          </Box>

          {restaurant.restaurantDetails?.cuisine && (
            <Box display="flex" flexWrap="wrap" gap={0.5} mb={1}>
              {restaurant.restaurantDetails.cuisine.slice(0, 3).map((cuisine, index) => (
                <Chip key={index} label={cuisine} size="small" />
              ))}
            </Box>
          )}

          {restaurant.restaurantDetails?.priceRange && (
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Price Range: {restaurant.restaurantDetails.priceRange}
            </Typography>
          )}

          {restaurant.location?.address && (
            <Box display="flex" alignItems="center" gap={0.5} mb={1}>
              <LocationOn fontSize="small" color="action" />
              <Typography variant="body2" color="text.secondary">
                {restaurant.location.address}
              </Typography>
            </Box>
          )}

          {restaurant.phone && (
            <Box display="flex" alignItems="center" gap={0.5} mb={1}>
              <Phone fontSize="small" color="action" />
              <Typography variant="body2" color="text.secondary">
                {restaurant.phone}
              </Typography>
            </Box>
          )}

          {restaurant.bio && (
            <Typography variant="body2" color="text.secondary" paragraph>
              {restaurant.bio.length > 100 ? `${restaurant.bio.substring(0, 100)}...` : restaurant.bio}
            </Typography>
          )}
        </CardContent>

        <Box sx={{ p: 2, pt: 0 }}>
          <Button
            fullWidth
            variant="contained"
            onClick={() => handleBookTable(restaurant)}
            startIcon={<Schedule />}
          >
            Book Table
          </Button>
        </Box>
      </Card>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Discover Restaurants
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Find and book amazing restaurants in your area
      </Typography>

      {/* Filters */}
      <Box sx={{ mb: 4 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search restaurants or locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Cuisine</InputLabel>
              <Select
                value={cuisineFilter}
                label="Cuisine"
                onChange={(e) => setCuisineFilter(e.target.value)}
              >
                <MenuItem value="">All Cuisines</MenuItem>
                {cuisines.map((cuisine) => (
                  <MenuItem key={cuisine} value={cuisine}>
                    {cuisine}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Price Range</InputLabel>
              <Select
                value={priceFilter}
                label="Price Range"
                onChange={(e) => setPriceFilter(e.target.value)}
              >
                <MenuItem value="">All Prices</MenuItem>
                {priceRanges.map((price) => (
                  <MenuItem key={price} value={price}>
                    {price}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>

      {/* Restaurant Grid */}
      <Grid container spacing={3}>
        {filteredRestaurants.map((restaurant) => (
          <Grid item xs={12} sm={6} md={4} key={restaurant._id}>
            <RestaurantCard restaurant={restaurant} />
          </Grid>
        ))}
      </Grid>

      {filteredRestaurants.length === 0 && !loading && (
        <Box textAlign="center" py={8}>
          <RestaurantIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            No restaurants found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your search filters
          </Typography>
        </Box>
      )}

      {/* Booking Dialog */}
      <Dialog
        open={bookingDialog.open}
        onClose={() => setBookingDialog({ open: false, restaurant: null })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Book a Table at {bookingDialog.restaurant?.name}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" paragraph>
            You'll be redirected to the booking page to complete your reservation.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBookingDialog({ open: false, restaurant: null })}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              // Navigate to booking page
              window.location.href = `/bookings?restaurant=${bookingDialog.restaurant?._id}`;
            }}
          >
            Continue to Booking
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Restaurants;
