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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Divider,
  Rating,
  InputAdornment,
} from '@mui/material';
import {
  Add,
  Search,
  Schedule,
  People,
  Star,
  Favorite,
  FavoriteBorder,
  Share,
  Delete,
  Edit,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const Recipes = () => {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState([]);
  const [myRecipes, setMyRecipes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [createDialog, setCreateDialog] = useState(false);
  const [viewDialog, setViewDialog] = useState(false);
  const [recipeForm, setRecipeForm] = useState({
    title: '',
    description: '',
    ingredients: [{ name: '', quantity: '', unit: '' }],
    instructions: [''],
    cookingTime: '',
    servings: '',
    difficulty: 'easy',
    category: '',
    tags: [],
    images: [],
  });

  const categories = ['Appetizer', 'Main Course', 'Dessert', 'Beverage', 'Snack', 'Breakfast', 'Lunch', 'Dinner'];
  const difficulties = ['easy', 'medium', 'hard'];

  useEffect(() => {
    fetchRecipes();
    fetchMyRecipes();
  }, []);

  const fetchRecipes = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/recipes');
      setRecipes(response.data.recipes);
    } catch (error) {
      console.error('Error fetching recipes:', error);
    }
  };

  const fetchMyRecipes = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/recipes/my-recipes');
      setMyRecipes(response.data.recipes);
    } catch (error) {
      console.error('Error fetching my recipes:', error);
    }
  };

  const createRecipe = async () => {
    try {
      // Client-side validation and normalization
      const ingredients = (recipeForm.ingredients || [])
        .filter(i => (i?.name || '').trim() && (i?.quantity || '').trim())
        .map(i => ({ name: i.name.trim(), quantity: String(i.quantity).trim(), unit: (i.unit || '').trim() }));

      const instructions = (recipeForm.instructions || [])
        .map(s => (typeof s === 'string' ? s : ''))
        .map(s => s.trim())
        .filter(Boolean);

      if (!recipeForm.title.trim()) {
        alert('Please enter a recipe title.');
        return;
      }
      if (ingredients.length === 0) {
        alert('Please add at least one ingredient with name and quantity.');
        return;
      }
      if (instructions.length === 0) {
        alert('Please add at least one instruction step.');
        return;
      }

      const payload = {
        title: recipeForm.title.trim(),
        description: recipeForm.description?.trim() || '',
        ingredients,
        instructions,
        cookingTime: recipeForm.cookingTime ? Number(recipeForm.cookingTime) : undefined,
        servings: recipeForm.servings ? Number(recipeForm.servings) : undefined,
        difficulty: recipeForm.difficulty,
        category: recipeForm.category,
        tags: recipeForm.tags,
        images: recipeForm.images,
      };

      const response = await axios.post('http://localhost:5001/api/recipes', payload);
      setMyRecipes([response.data.recipe, ...myRecipes]);
      setCreateDialog(false);
      resetForm();
    } catch (error) {
      const msg = error.response?.data?.message || 'Error creating recipe';
      console.error('Error creating recipe:', error);
      alert(msg);
    }
  };

  const resetForm = () => {
    setRecipeForm({
      title: '',
      description: '',
      ingredients: [{ name: '', quantity: '', unit: '' }],
      instructions: [''],
      cookingTime: '',
      servings: '',
      difficulty: 'easy',
      category: '',
      tags: [],
      images: [],
    });
  };

  const addIngredient = () => {
    setRecipeForm({
      ...recipeForm,
      ingredients: [...recipeForm.ingredients, { name: '', quantity: '', unit: '' }],
    });
  };

  const addInstruction = () => {
    setRecipeForm({
      ...recipeForm,
      instructions: [...recipeForm.instructions, ''],
    });
  };

  const updateIngredient = (index, field, value) => {
    const newIngredients = [...recipeForm.ingredients];
    newIngredients[index][field] = value;
    setRecipeForm({ ...recipeForm, ingredients: newIngredients });
  };

  const updateInstruction = (index, value) => {
    const newInstructions = [...recipeForm.instructions];
    newInstructions[index] = value;
    setRecipeForm({ ...recipeForm, instructions: newInstructions });
  };

  const filteredRecipes = recipes.filter(recipe => {
    const matchesSearch = recipe.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         recipe.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !categoryFilter || recipe.category === categoryFilter;
    const matchesDifficulty = !difficultyFilter || recipe.difficulty === difficultyFilter;
    
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  const RecipeCard = ({ recipe, showActions = false }) => (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardMedia
        component="img"
        height="200"
        image={recipe.images?.[0] || '/api/placeholder/400/200'}
        alt={recipe.title}
      />
      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          {recipe.title}
        </Typography>

        <Box display="flex" alignItems="center" gap={1} mb={1}>
          <Avatar src={recipe.author?.profilePicture} sx={{ width: 24, height: 24 }}>
            {recipe.author?.name?.charAt(0)}
          </Avatar>
          <Typography variant="body2" color="text.secondary">
            by {recipe.author?.name}
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" paragraph>
          {recipe.description?.length > 100 
            ? `${recipe.description.substring(0, 100)}...` 
            : recipe.description}
        </Typography>

        <Box display="flex" gap={1} mb={2}>
          <Chip label={recipe.difficulty} color={
            recipe.difficulty === 'easy' ? 'success' :
            recipe.difficulty === 'medium' ? 'warning' : 'error'
          } size="small" />
          {recipe.category && (
            <Chip label={recipe.category} variant="outlined" size="small" />
          )}
        </Box>

        <Box display="flex" alignItems="center" gap={2} mb={1}>
          <Box display="flex" alignItems="center" gap={0.5}>
            <Schedule fontSize="small" color="action" />
            <Typography variant="caption">
              {recipe.cookingTime} min
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={0.5}>
            <People fontSize="small" color="action" />
            <Typography variant="caption">
              {recipe.servings} servings
            </Typography>
          </Box>
        </Box>

        <Box display="flex" alignItems="center" gap={1}>
          <Rating value={recipe.averageRating || 0} precision={0.1} readOnly size="small" />
          <Typography variant="caption" color="text.secondary">
            ({recipe.reviews?.length || 0} reviews)
          </Typography>
        </Box>
      </CardContent>

      <CardActions>
        <Button
          size="small"
          onClick={() => {
            setSelectedRecipe(recipe);
            setViewDialog(true);
          }}
        >
          View Recipe
        </Button>
        <IconButton size="small">
          <FavoriteBorder />
        </IconButton>
        <IconButton size="small">
          <Share />
        </IconButton>
        {showActions && recipe.author?._id === user?._id && (
          <>
            <IconButton size="small">
              <Edit />
            </IconButton>
            <IconButton size="small" color="error">
              <Delete />
            </IconButton>
          </>
        )}
      </CardActions>
    </Card>
  );

  const RecipeDetailsDialog = ({ recipe, open, onClose }) => {
    if (!recipe) return null;

    return (
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h5">{recipe.title}</Typography>
            <Box display="flex" gap={1}>
              <IconButton>
                <FavoriteBorder />
              </IconButton>
              <IconButton>
                <Share />
              </IconButton>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent>
          {recipe.images?.[0] && (
            <Box mb={2}>
              <img
                src={recipe.images[0]}
                alt={recipe.title}
                style={{ width: '100%', maxHeight: 300, objectFit: 'cover', borderRadius: 8 }}
              />
            </Box>
          )}

          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <Avatar src={recipe.author?.profilePicture}>
              {recipe.author?.name?.charAt(0)}
            </Avatar>
            <Box>
              <Typography variant="body1" fontWeight="bold">
                {recipe.author?.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Recipe author
              </Typography>
            </Box>
          </Box>

          <Typography variant="body1" paragraph>
            {recipe.description}
          </Typography>

          <Grid container spacing={2} mb={3}>
            <Grid item xs={4}>
              <Box textAlign="center">
                <Schedule color="primary" />
                <Typography variant="body2" fontWeight="bold">
                  {recipe.cookingTime} min
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Cook time
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={4}>
              <Box textAlign="center">
                <People color="primary" />
                <Typography variant="body2" fontWeight="bold">
                  {recipe.servings}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Servings
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={4}>
              <Box textAlign="center">
                <Star color="primary" />
                <Typography variant="body2" fontWeight="bold">
                  {recipe.difficulty}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Difficulty
                </Typography>
              </Box>
            </Grid>
          </Grid>

          <Typography variant="h6" gutterBottom>
            Ingredients
          </Typography>
          <List dense>
            {recipe.ingredients?.map((ingredient, index) => (
              <ListItem key={index}>
                <ListItemText
                  primary={`${ingredient.quantity} ${ingredient.unit} ${ingredient.name}`}
                />
              </ListItem>
            ))}
          </List>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" gutterBottom>
            Instructions
          </Typography>
          <List>
            {recipe.instructions?.map((instruction, index) => (
              <ListItem key={index}>
                <ListItemText
                  primary={`${index + 1}. ${instruction}`}
                />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h3" component="h1" gutterBottom>
            Recipe Community
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Discover and share amazing recipes with fellow food lovers
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialog(true)}
        >
          Share Recipe
        </Button>
      </Box>

      {/* Filters */}
      <Box sx={{ mb: 4 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search recipes..."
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
              <InputLabel>Category</InputLabel>
              <Select
                value={categoryFilter}
                label="Category"
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <MenuItem value="">All Categories</MenuItem>
                {categories.map((category) => (
                  <MenuItem key={category} value={category}>
                    {category}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Difficulty</InputLabel>
              <Select
                value={difficultyFilter}
                label="Difficulty"
                onChange={(e) => setDifficultyFilter(e.target.value)}
              >
                <MenuItem value="">All Difficulties</MenuItem>
                {difficulties.map((difficulty) => (
                  <MenuItem key={difficulty} value={difficulty}>
                    {difficulty}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>

      {/* Recipes Grid */}
      <Grid container spacing={3}>
        {filteredRecipes.map((recipe) => (
          <Grid item xs={12} sm={6} md={4} key={recipe._id}>
            <RecipeCard recipe={recipe} />
          </Grid>
        ))}
      </Grid>

      {/* Create Recipe Dialog */}
      <Dialog open={createDialog} onClose={() => setCreateDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Share Your Recipe</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Recipe Title"
                value={recipeForm.title}
                onChange={(e) => setRecipeForm({ ...recipeForm, title: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description"
                value={recipeForm.description}
                onChange={(e) => setRecipeForm({ ...recipeForm, description: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="number"
                label="Cooking Time (minutes)"
                value={recipeForm.cookingTime}
                onChange={(e) => setRecipeForm({ ...recipeForm, cookingTime: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="number"
                label="Servings"
                value={recipeForm.servings}
                onChange={(e) => setRecipeForm({ ...recipeForm, servings: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Difficulty</InputLabel>
                <Select
                  value={recipeForm.difficulty}
                  label="Difficulty"
                  onChange={(e) => setRecipeForm({ ...recipeForm, difficulty: e.target.value })}
                >
                  {difficulties.map((difficulty) => (
                    <MenuItem key={difficulty} value={difficulty}>
                      {difficulty}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle1" gutterBottom>
                Ingredients
              </Typography>
              {recipeForm.ingredients.map((ingredient, index) => (
                <Grid container spacing={1} key={index} sx={{ mb: 1 }}>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Ingredient name"
                      value={ingredient.name}
                      onChange={(e) => updateIngredient(index, 'name', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={3}>
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Quantity"
                      value={ingredient.quantity}
                      onChange={(e) => updateIngredient(index, 'quantity', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={3}>
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Unit"
                      value={ingredient.unit}
                      onChange={(e) => updateIngredient(index, 'unit', e.target.value)}
                    />
                  </Grid>
                </Grid>
              ))}
              <Button size="small" onClick={addIngredient}>
                Add Ingredient
              </Button>
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle1" gutterBottom>
                Instructions
              </Typography>
              {recipeForm.instructions.map((instruction, index) => (
                <TextField
                  key={index}
                  fullWidth
                  multiline
                  rows={2}
                  placeholder={`Step ${index + 1}`}
                  value={instruction}
                  onChange={(e) => updateInstruction(index, e.target.value)}
                  sx={{ mb: 1 }}
                />
              ))}
              <Button size="small" onClick={addInstruction}>
                Add Step
              </Button>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialog(false)}>Cancel</Button>
          <Button
            onClick={createRecipe}
            variant="contained"
            disabled={
              !recipeForm.title?.trim() ||
              !recipeForm.description?.trim() ||
              !(recipeForm.ingredients || []).some(i => (i?.name || '').trim() && (i?.quantity || '').trim()) ||
              !(recipeForm.instructions || []).some(s => (typeof s === 'string' ? s : '').trim())
            }
          >
            Share Recipe
          </Button>
        </DialogActions>
      </Dialog>

      {/* Recipe Details Dialog */}
      <RecipeDetailsDialog
        recipe={selectedRecipe}
        open={viewDialog}
        onClose={() => setViewDialog(false)}
      />
    </Container>
  );
};

export default Recipes;
