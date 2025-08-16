import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  IconButton,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Rating,
} from '@mui/material';
import {
  PhotoCamera,
  Close,
  LocationOn,
  Restaurant,
  LocalDining,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const CreatePostDialog = ({ open, onClose, onPostCreated }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    text: '',
    postType: 'general',
    images: [],
    location: { name: '' },
    foodData: {
      dishName: '',
      cuisine: '',
      rating: 0,
      spiceLevel: '',
      allergens: [],
      price: '',
    },
    recipeData: {
      title: '',
      ingredients: [{ name: '', quantity: '', unit: '' }],
      instructions: [''],
      cookingTime: '',
      servings: '',
      difficulty: 'easy',
    },
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleFoodDataChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      foodData: {
        ...prev.foodData,
        [field]: value,
      },
    }));
  };

  const handleRecipeDataChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      recipeData: {
        ...prev.recipeData,
        [field]: value,
      },
    }));
  };

  const addIngredient = () => {
    setFormData(prev => ({
      ...prev,
      recipeData: {
        ...prev.recipeData,
        ingredients: [...prev.recipeData.ingredients, { name: '', quantity: '', unit: '' }],
      },
    }));
  };

  const addInstruction = () => {
    setFormData(prev => ({
      ...prev,
      recipeData: {
        ...prev.recipeData,
        instructions: [...prev.recipeData.instructions, ''],
      },
    }));
  };

  const handleSubmit = async () => {
    if (!formData.text.trim() && formData.images.length === 0) {
      alert('Please add some content to your post');
      return;
    }

    setLoading(true);
    try {
      const postData = {
        content: {
          text: formData.text,
          images: formData.images,
          location: formData.location.name ? formData.location : null,
        },
        postType: formData.postType,
      };

      if (formData.postType === 'food_photo' || formData.postType === 'review') {
        postData.foodData = formData.foodData;
      }

      if (formData.postType === 'recipe') {
        postData.recipeData = formData.recipeData;
      }

      const response = await axios.post('http://localhost:5001/api/posts', postData);
      onPostCreated(response.data.post);
      handleClose();
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Failed to create post. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      text: '',
      postType: 'general',
      images: [],
      location: { name: '' },
      foodData: {
        dishName: '',
        cuisine: '',
        rating: 0,
        spiceLevel: '',
        allergens: [],
        price: '',
      },
      recipeData: {
        title: '',
        ingredients: [{ name: '', quantity: '', unit: '' }],
        instructions: [''],
        cookingTime: '',
        servings: '',
        difficulty: 'easy',
      },
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Create New Post</Typography>
          <IconButton onClick={handleClose}>
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ mb: 3 }}>
          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="What's on your mind?"
            value={formData.text}
            onChange={(e) => handleInputChange('text', e.target.value)}
            variant="outlined"
          />
        </Box>

        <Box sx={{ mb: 3 }}>
          <FormControl fullWidth>
            <InputLabel>Post Type</InputLabel>
            <Select
              value={formData.postType}
              label="Post Type"
              onChange={(e) => handleInputChange('postType', e.target.value)}
            >
              <MenuItem value="general">General</MenuItem>
              <MenuItem value="food_photo">Food Photo</MenuItem>
              <MenuItem value="recipe">Recipe</MenuItem>
              <MenuItem value="review">Restaurant Review</MenuItem>
              <MenuItem value="memory">Dining Memory</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Box sx={{ mb: 3 }}>
          <TextField
            fullWidth
            placeholder="Add location..."
            value={formData.location.name}
            onChange={(e) => handleInputChange('location', { name: e.target.value })}
            InputProps={{
              startAdornment: <LocationOn sx={{ mr: 1, color: 'action.active' }} />,
            }}
          />
        </Box>

        {/* Food Data Fields */}
        {(formData.postType === 'food_photo' || formData.postType === 'review') && (
          <Box sx={{ mb: 3, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            <Typography variant="subtitle1" gutterBottom>
              Food Details
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Dish Name"
                  value={formData.foodData.dishName}
                  onChange={(e) => handleFoodDataChange('dishName', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Cuisine"
                  value={formData.foodData.cuisine}
                  onChange={(e) => handleFoodDataChange('cuisine', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Box>
                  <Typography component="legend">Rating</Typography>
                  <Rating
                    value={formData.foodData.rating}
                    onChange={(e, newValue) => handleFoodDataChange('rating', newValue)}
                  />
                </Box>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Spice Level</InputLabel>
                  <Select
                    value={formData.foodData.spiceLevel}
                    label="Spice Level"
                    onChange={(e) => handleFoodDataChange('spiceLevel', e.target.value)}
                  >
                    <MenuItem value="mild">Mild</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="hot">Hot</MenuItem>
                    <MenuItem value="extra-hot">Extra Hot</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Recipe Data Fields */}
        {formData.postType === 'recipe' && (
          <Box sx={{ mb: 3, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            <Typography variant="subtitle1" gutterBottom>
              Recipe Details
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Recipe Title"
                  value={formData.recipeData.title}
                  onChange={(e) => handleRecipeDataChange('title', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Cooking Time (minutes)"
                  type="number"
                  value={formData.recipeData.cookingTime}
                  onChange={(e) => handleRecipeDataChange('cookingTime', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Servings"
                  type="number"
                  value={formData.recipeData.servings}
                  onChange={(e) => handleRecipeDataChange('servings', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth>
                  <InputLabel>Difficulty</InputLabel>
                  <Select
                    value={formData.recipeData.difficulty}
                    label="Difficulty"
                    onChange={(e) => handleRecipeDataChange('difficulty', e.target.value)}
                  >
                    <MenuItem value="easy">Easy</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="hard">Hard</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
              Ingredients
            </Typography>
            {formData.recipeData.ingredients.map((ingredient, index) => (
              <Grid container spacing={1} key={index} sx={{ mb: 1 }}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Ingredient name"
                    value={ingredient.name}
                    onChange={(e) => {
                      const newIngredients = [...formData.recipeData.ingredients];
                      newIngredients[index].name = e.target.value;
                      handleRecipeDataChange('ingredients', newIngredients);
                    }}
                  />
                </Grid>
                <Grid item xs={3}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Quantity"
                    value={ingredient.quantity}
                    onChange={(e) => {
                      const newIngredients = [...formData.recipeData.ingredients];
                      newIngredients[index].quantity = e.target.value;
                      handleRecipeDataChange('ingredients', newIngredients);
                    }}
                  />
                </Grid>
                <Grid item xs={3}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Unit"
                    value={ingredient.unit}
                    onChange={(e) => {
                      const newIngredients = [...formData.recipeData.ingredients];
                      newIngredients[index].unit = e.target.value;
                      handleRecipeDataChange('ingredients', newIngredients);
                    }}
                  />
                </Grid>
              </Grid>
            ))}
            <Button size="small" onClick={addIngredient}>
              Add Ingredient
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
        >
          {loading ? 'Posting...' : 'Post'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CreatePostDialog;
