import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  TextField,
  Button,
  IconButton,
  Divider,
  Chip,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const EmptyState = () => (
  <Box textAlign="center" py={6}>
    <Typography variant="h6" color="text.secondary">
      No menu available yet.
    </Typography>
    <Typography variant="body2" color="text.secondary">
      Please check back later.
    </Typography>
  </Box>
);

const Menu = () => {
  const { user, isRestaurant } = useAuth();
  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (isRestaurant) {
          const res = await axios.get('http://localhost:5001/api/restaurants/owner/me');
          setRestaurant(res.data.restaurant || null);
          setMenu(res.data.restaurant?.menu || []);
        } else {
          // For non-restaurants, show a consolidated public menu view of all restaurants or prompt selection.
          // Keeping minimal: show an empty state if not scoped to a specific restaurant.
          setRestaurant(null);
          setMenu([]);
        }
      } catch (e) {
        setRestaurant(null);
        setMenu([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isRestaurant]);

  const addCategory = () => setMenu([...menu, { category: '', items: [] }]);
  const removeCategory = (index) => setMenu(menu.filter((_, i) => i !== index));
  const updateCategory = (index, field, value) => {
    const next = [...menu];
    next[index] = { ...next[index], [field]: value };
    setMenu(next);
  };

  const addItem = (catIdx) => {
    const next = [...menu];
    next[catIdx].items = next[catIdx].items || [];
    next[catIdx].items.push({ name: '', description: '', price: 0, allergens: [], dietaryTags: [], spiceLevel: 'mild' });
    setMenu(next);
  };

  const removeItem = (catIdx, itemIdx) => {
    const next = [...menu];
    next[catIdx].items.splice(itemIdx, 1);
    setMenu(next);
  };

  const updateItem = (catIdx, itemIdx, field, value) => {
    const next = [...menu];
    next[catIdx].items[itemIdx] = { ...next[catIdx].items[itemIdx], [field]: value };
    setMenu(next);
  };

  const updateListField = (catIdx, itemIdx, field, csv) => {
    updateItem(catIdx, itemIdx, field, csv.split(',').map(s => s.trim()).filter(Boolean));
  };

  const saveMenu = async () => {
    if (!isRestaurant) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      await axios.put('http://localhost:5001/api/restaurants/owner/me/menu', { menu });
      setSuccess('Menu saved successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to save menu. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Menu
      </Typography>

      {loading ? (
        <Typography>Loading...</Typography>
      ) : isRestaurant ? (
        <Box>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}

          {!restaurant && (
            <Alert severity="info" sx={{ mb: 2 }}>
              You don't have a restaurant profile yet. Please create one to manage your menu.
            </Alert>
          )}

          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Categories</Typography>
            <Button variant="outlined" startIcon={<Add />} onClick={addCategory}>
              Add Category
            </Button>
          </Box>

          {menu.length === 0 && <EmptyState />}

          <Grid container spacing={2}>
            {menu.map((cat, i) => (
              <Grid item xs={12} key={i}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center" gap={1} mb={2}>
                      <TextField
                        label="Category"
                        size="small"
                        value={cat.category}
                        onChange={(e) => updateCategory(i, 'category', e.target.value)}
                      />
                      <IconButton color="error" onClick={() => removeCategory(i)}>
                        <Delete />
                      </IconButton>
                    </Box>

                    <Divider sx={{ my: 2 }}>
                      <Chip label="Items" size="small" />
                    </Divider>

                    {(cat.items || []).map((item, j) => (
                      <Box key={j} display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr' }} gap={2} mb={2}>
                        <TextField
                          label="Name"
                          value={item.name}
                          onChange={(e) => updateItem(i, j, 'name', e.target.value)}
                        />
                        <TextField
                          label="Price"
                          type="number"
                          value={item.price}
                          onChange={(e) => updateItem(i, j, 'price', Number(e.target.value))}
                        />
                        <TextField
                          label="Description"
                          value={item.description}
                          onChange={(e) => updateItem(i, j, 'description', e.target.value)}
                        />
                        <TextField
                          label="Allergens (comma separated)"
                          value={(item.allergens || []).join(', ')}
                          onChange={(e) => updateListField(i, j, 'allergens', e.target.value)}
                        />
                        <TextField
                          label="Dietary Tags (comma separated)"
                          value={(item.dietaryTags || []).join(', ')}
                          onChange={(e) => updateListField(i, j, 'dietaryTags', e.target.value)}
                        />
                        <FormControl fullWidth>
                          <InputLabel>Spice Level</InputLabel>
                          <Select
                            value={item.spiceLevel || 'mild'}
                            label="Spice Level"
                            onChange={(e) => updateItem(i, j, 'spiceLevel', e.target.value)}
                          >
                            <MenuItem value="mild">Mild</MenuItem>
                            <MenuItem value="medium">Medium</MenuItem>
                            <MenuItem value="hot">Hot</MenuItem>
                            <MenuItem value="extra-hot">Extra Hot</MenuItem>
                          </Select>
                        </FormControl>
                        <Box>
                          <IconButton color="error" onClick={() => removeItem(i, j)}>
                            <Delete />
                          </IconButton>
                        </Box>
                      </Box>
                    ))}

                    <Button size="small" startIcon={<Add />} onClick={() => addItem(i)}>
                      Add Item
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Box mt={3}>
            <Button variant="contained" onClick={saveMenu} disabled={saving}>
              {saving ? 'Saving...' : 'Save & Publish Menu'}
            </Button>
          </Box>
        </Box>
      ) : (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Restaurant Menus
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Browse restaurant pages to view their menus. A centralized browse will be added here.
            </Typography>
            <EmptyState />
          </CardContent>
        </Card>
      )}
    </Container>
  );
};

export default Menu;
