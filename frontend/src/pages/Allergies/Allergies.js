import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Chip,
  Divider,
} from '@mui/material';
import axios from 'axios';

const Allergies = () => {
  const [profile, setProfile] = useState({ allergies: [], dietaryRestrictions: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [ingredientsCsv, setIngredientsCsv] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await axios.get('http://localhost:5001/api/allergies/profile');
      setProfile({
        allergies: res.data.allergies || [],
        dietaryRestrictions: res.data.dietaryRestrictions || [],
      });
    } catch (e) {
      console.error('Error loading allergy profile', e);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async () => {
    setSaving(true);
    try {
      const payload = {
        allergies: profile.allergies,
        dietaryRestrictions: profile.dietaryRestrictions,
      };
      await axios.put('http://localhost:5001/api/allergies/profile', payload);
    } catch (e) {
      console.error('Error updating allergy profile', e);
    } finally {
      setSaving(false);
    }
  };

  const checkDish = async () => {
    setChecking(true);
    setCheckResult(null);
    try {
      const ingredients = ingredientsCsv
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const res = await axios.post('http://localhost:5001/api/allergies/check', {
        dishName: 'Custom dish',
        ingredients,
      });
      setCheckResult(res.data);
    } catch (e) {
      console.error('Error checking allergens', e);
    } finally {
      setChecking(false);
    }
  };

  const updateCsvField = (key, csv) => {
    const arr = csv
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    setProfile({ ...profile, [key]: arr });
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Allergy & Dietary Preferences
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            My Allergy Profile
          </Typography>
          {loading ? (
            <Typography>Loading...</Typography>
          ) : (
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Allergies (comma separated)"
                  value={(profile.allergies || []).join(', ')}
                  onChange={(e) => updateCsvField('allergies', e.target.value)}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Dietary Restrictions (comma separated)"
                  placeholder="Vegetarian, Vegan, Gluten-free, Dairy-free, ..."
                  value={(profile.dietaryRestrictions || []).join(', ')}
                  onChange={(e) => updateCsvField('dietaryRestrictions', e.target.value)}
                />
              </Grid>
              <Grid item xs={12}>
                <Button variant="contained" onClick={updateProfile} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Preferences'}
                </Button>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Quick Allergy Check for a Dish
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Ingredients (comma separated)"
                placeholder="milk, peanut, shrimp, wheat, ..."
                value={ingredientsCsv}
                onChange={(e) => setIngredientsCsv(e.target.value)}
              />
            </Grid>
            <Grid item xs={12}>
              <Button variant="contained" onClick={checkDish} disabled={checking}>
                {checking ? 'Checking...' : 'Check Dish'}
              </Button>
            </Grid>
          </Grid>

          {checkResult && (
            <Box sx={{ mt: 2 }}>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" gutterBottom>
                Result: {checkResult.recommendation}
              </Typography>
              {!!(checkResult.alerts || []).length && (
                <Box sx={{ mb: 1 }}>
                  {(checkResult.alerts || []).map((a, i) => (
                    <Chip key={i} color="error" label={`Allergen: ${a.allergen} (${a.ingredient})`} sx={{ mr: 1, mb: 1 }} />
                  ))}
                </Box>
              )}
              {!!(checkResult.warnings || []).length && (
                <Box>
                  {(checkResult.warnings || []).map((w, i) => (
                    <Chip key={i} color="warning" label={`Warning: ${w.ingredient} vs ${w.restriction}`} sx={{ mr: 1, mb: 1 }} />
                  ))}
                </Box>
              )}
            </Box>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};

export default Allergies;
