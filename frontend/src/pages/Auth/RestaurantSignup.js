import React, { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Link,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Chip,
  FormControlLabel,
  Switch,
} from '@mui/material';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const RestaurantSignup = () => {
  const navigate = useNavigate();
  const { registerRestaurant } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    description: '',
    cuisine: [],
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
    },
    contact: {
      phone: '',
      email: '',
      website: '',
    },
    priceRange: '',
    capacity: '',
    amenities: [],
    acceptsReservations: true,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [cuisineInput, setCuisineInput] = useState('');
  const [amenityInput, setAmenityInput] = useState('');

  const cuisineOptions = [
    'Italian', 'Chinese', 'Mexican', 'Indian', 'Japanese', 'Thai', 'French',
    'Mediterranean', 'American', 'Korean', 'Vietnamese', 'Greek', 'Spanish',
    'Lebanese', 'Turkish', 'Ethiopian', 'Moroccan', 'Brazilian', 'Peruvian'
  ];

  const amenityOptions = [
    'WiFi', 'Parking', 'Outdoor Seating', 'Delivery', 'Takeout', 'Bar',
    'Live Music', 'Pet Friendly', 'Wheelchair Accessible', 'Private Dining',
    'Catering', 'Happy Hour', 'Brunch', 'Late Night', 'Vegan Options'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSwitchChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.checked
    }));
  };

  const addCuisine = () => {
    if (cuisineInput && !formData.cuisine.includes(cuisineInput)) {
      setFormData(prev => ({
        ...prev,
        cuisine: [...prev.cuisine, cuisineInput]
      }));
      setCuisineInput('');
    }
  };

  const removeCuisine = (cuisineToRemove) => {
    setFormData(prev => ({
      ...prev,
      cuisine: prev.cuisine.filter(c => c !== cuisineToRemove)
    }));
  };

  const addAmenity = () => {
    if (amenityInput && !formData.amenities.includes(amenityInput)) {
      setFormData(prev => ({
        ...prev,
        amenities: [...prev.amenities, amenityInput]
      }));
      setAmenityInput('');
    }
  };

  const removeAmenity = (amenityToRemove) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.filter(a => a !== amenityToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    const { confirmPassword, ...submitData } = formData;
    // Convert capacity to number if provided
    if (submitData.capacity) {
      submitData.capacity = parseInt(submitData.capacity);
    }

    const result = await registerRestaurant(submitData);
    
    if (result.success) {
      setSuccess(result.message || 'Restaurant account created successfully!');
      setTimeout(() => {
        navigate('/feed');
      }, 2000);
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <Container component="main" maxWidth="lg">
      <Box
        sx={{
          marginTop: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
          <Typography component="h1" variant="h4" align="center" gutterBottom>
            Join LocalEat as a Restaurant
          </Typography>
          <Typography variant="body2" align="center" color="text.secondary" gutterBottom>
            Create your restaurant profile and connect with food lovers
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mt: 2, mb: 2 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mt: 2, mb: 2 }}>
              {success}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
              Account Information
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  id="email"
                  label="Login Email"
                  name="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  name="password"
                  label="Password"
                  type="password"
                  id="password"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  name="confirmPassword"
                  label="Confirm Password"
                  type="password"
                  id="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                />
              </Grid>
            </Grid>

            <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
              Restaurant Information
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  required
                  fullWidth
                  id="name"
                  label="Restaurant Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel id="priceRange-label">Price Range</InputLabel>
                  <Select
                    labelId="priceRange-label"
                    id="priceRange"
                    name="priceRange"
                    value={formData.priceRange}
                    label="Price Range"
                    onChange={handleChange}
                  >
                    <MenuItem value="$">$ - Budget Friendly</MenuItem>
                    <MenuItem value="$$">$$ - Moderate</MenuItem>
                    <MenuItem value="$$$">$$$ - Expensive</MenuItem>
                    <MenuItem value="$$$$">$$$$ - Very Expensive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  id="description"
                  label="Restaurant Description"
                  name="description"
                  multiline
                  rows={3}
                  placeholder="Tell customers about your restaurant..."
                  value={formData.description}
                  onChange={handleChange}
                />
              </Grid>
            </Grid>

            <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
              Address
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  required
                  fullWidth
                  id="address.street"
                  label="Street Address"
                  name="address.street"
                  value={formData.address.street}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  required
                  fullWidth
                  id="address.city"
                  label="City"
                  name="address.city"
                  value={formData.address.city}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  required
                  fullWidth
                  id="address.state"
                  label="State"
                  name="address.state"
                  value={formData.address.state}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  required
                  fullWidth
                  id="address.zipCode"
                  label="ZIP Code"
                  name="address.zipCode"
                  value={formData.address.zipCode}
                  onChange={handleChange}
                />
              </Grid>
            </Grid>

            <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
              Contact Information
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField
                  required
                  fullWidth
                  id="contact.phone"
                  label="Phone Number"
                  name="contact.phone"
                  value={formData.contact.phone}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  id="contact.email"
                  label="Public Contact Email"
                  name="contact.email"
                  placeholder="(Optional - different from login email)"
                  value={formData.contact.email}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  id="contact.website"
                  label="Website"
                  name="contact.website"
                  placeholder="https://yourrestaurant.com"
                  value={formData.contact.website}
                  onChange={handleChange}
                />
              </Grid>
            </Grid>

            <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
              Restaurant Details
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                  <FormControl fullWidth>
                    <InputLabel>Add Cuisine Type</InputLabel>
                    <Select
                      value={cuisineInput}
                      onChange={(e) => setCuisineInput(e.target.value)}
                      label="Add Cuisine Type"
                    >
                      {cuisineOptions.map(cuisine => (
                        <MenuItem key={cuisine} value={cuisine}>{cuisine}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Button onClick={addCuisine} variant="outlined">Add</Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {formData.cuisine.map(cuisine => (
                    <Chip
                      key={cuisine}
                      label={cuisine}
                      onDelete={() => removeCuisine(cuisine)}
                      size="small"
                    />
                  ))}
                </Box>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  id="capacity"
                  label="Seating Capacity"
                  name="capacity"
                  type="number"
                  value={formData.capacity}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                  <FormControl fullWidth>
                    <InputLabel>Add Amenity</InputLabel>
                    <Select
                      value={amenityInput}
                      onChange={(e) => setAmenityInput(e.target.value)}
                      label="Add Amenity"
                    >
                      {amenityOptions.map(amenity => (
                        <MenuItem key={amenity} value={amenity}>{amenity}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Button onClick={addAmenity} variant="outlined">Add</Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {formData.amenities.map(amenity => (
                    <Chip
                      key={amenity}
                      label={amenity}
                      onDelete={() => removeAmenity(amenity)}
                      size="small"
                    />
                  ))}
                </Box>
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.acceptsReservations}
                      onChange={handleSwitchChange}
                      name="acceptsReservations"
                    />
                  }
                  label="Accept Online Reservations"
                />
              </Grid>
            </Grid>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={loading}
            >
              {loading ? 'Creating Restaurant Account...' : 'Create Restaurant Account'}
            </Button>

            <Divider sx={{ my: 2 }}>
              <Typography variant="body2" color="text.secondary">
                OR
              </Typography>
            </Divider>

            <Box textAlign="center">
              <Typography variant="body2">
                Already have an account?{' '}
                <Link component={RouterLink} to="/login" variant="body2">
                  Sign in here
                </Link>
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                Looking to join as a food lover?{' '}
                <Link component={RouterLink} to="/register" variant="body2">
                  Create a foodie account
                </Link>
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default RestaurantSignup;
