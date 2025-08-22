import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  TextField,
  MenuItem,
  Button,
  Chip,
} from '@mui/material';
import axios from 'axios';

const todayStr = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: 'numeric' });
};

const Memories = () => {
  const [loading, setLoading] = useState(true);
  const [memories, setMemories] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [form, setForm] = useState({
    restaurant: '',
    visitDate: todayStr(),
    occasion: '',
    notes: '',
    overallExperience: { rating: 4 },
    photos: [],
  });
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetchMemories();
    fetchRestaurants();
  }, []);

  const fetchMemories = async () => {
    try {
      const res = await axios.get('http://localhost:5001/api/memories');
      setMemories(res.data || []);
    } catch (e) {
      console.error('Error loading memories', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchRestaurants = async () => {
    try {
      const resp = await axios.get('http://localhost:5001/api/users/restaurants');
      setRestaurants(resp.data.restaurants || []);
    } catch (e) {
      // ignore
    }
  };

  const createMemory = async () => {
    if (!form.restaurant || !form.visitDate) return;
    setChecking(true);
    try {
      const payload = {
        restaurant: form.restaurant,
        visitDate: new Date(form.visitDate),
        occasion: form.occasion || undefined,
        notes: form.notes || undefined,
        overallExperience: form.overallExperience,
        photos: form.photos,
      };
      const res = await axios.post('http://localhost:5001/api/memories', payload);
      setMemories([res.data, ...memories]);
      setForm({
        restaurant: '',
        visitDate: todayStr(),
        occasion: '',
        notes: '',
        overallExperience: { rating: 4 },
        photos: [],
      });
    } catch (e) {
      console.error('Error creating memory', e);
    } finally {
      setChecking(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Dining Memories
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Add a Memory
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                label="Restaurant"
                fullWidth
                value={form.restaurant}
                onChange={(e) => setForm({ ...form, restaurant: e.target.value })}
              >
                {restaurants.map(r => (
                  <MenuItem key={r._id} value={r._id}>{r.name}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Visit Date"
                type="date"
                fullWidth
                value={form.visitDate}
                onChange={(e) => setForm({ ...form, visitDate: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Occasion"
                placeholder="birthday, anniversary, ..."
                fullWidth
                value={form.occasion}
                onChange={(e) => setForm({ ...form, occasion: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Overall Rating (1-5)"
                type="number"
                inputProps={{ min: 1, max: 5 }}
                fullWidth
                value={form.overallExperience.rating}
                onChange={(e) => setForm({ ...form, overallExperience: { rating: Number(e.target.value) } })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Notes"
                multiline
                rows={3}
                fullWidth
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <Button variant="contained" onClick={createMemory} disabled={checking}>
                {checking ? 'Saving...' : 'Save Memory'}
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Typography variant="h6" gutterBottom>
        Timeline
      </Typography>

      {loading ? (
        <Typography>Loading...</Typography>
      ) : (
        <Grid container spacing={2}>
          {memories.map((m) => (
            <Grid item xs={12} key={m._id}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="start">
                    <Box>
                      <Typography variant="subtitle1" fontWeight={600}>{m.restaurant?.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(m.visitDate)} • Rating {m.overallExperience?.rating ?? '-'} / 5
                      </Typography>
                    </Box>
                    {m.tags?.length ? (
                      <Box>
                        {m.tags.map((t, i) => (
                          <Chip key={i} label={t} size="small" sx={{ mr: 0.5 }} />
                        ))}
                      </Box>
                    ) : null}
                  </Box>
                  {m.notes && (
                    <Typography variant="body2" sx={{ mt: 1 }}>{m.notes}</Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default Memories;
