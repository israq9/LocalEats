import React from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardMedia,
  useTheme,
} from '@mui/material';
import {
  Restaurant,
  People,
  EmojiEvents,
  Chat,
  MenuBook,
  Event,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: <Restaurant sx={{ fontSize: 40, color: theme.palette.primary.main }} />,
      title: 'Discover Restaurants',
      description: 'Find amazing restaurants and book your table instantly',
      action: () => navigate('/restaurants'),
    },
    {
      icon: <People sx={{ fontSize: 40, color: theme.palette.secondary.main }} />,
      title: 'Find Taste Buddies',
      description: 'Connect with fellow food lovers who share your taste',
      action: () => navigate(isAuthenticated ? '/taste-buddies' : '/register'),
    },
    {
      icon: <EmojiEvents sx={{ fontSize: 40, color: theme.palette.warning.main }} />,
      title: 'Join Challenges',
      description: 'Participate in exciting food challenges and contests',
      action: () => navigate(isAuthenticated ? '/challenges' : '/register'),
    },
    {
      icon: <Chat sx={{ fontSize: 40, color: theme.palette.info.main }} />,
      title: 'Chat with Diners',
      description: 'Connect and chat with other food enthusiasts',
      action: () => navigate(isAuthenticated ? '/chat' : '/register'),
    },
    {
      icon: <MenuBook sx={{ fontSize: 40, color: theme.palette.success.main }} />,
      title: 'Share Recipes',
      description: 'Discover and share amazing recipes with the community',
      action: () => navigate(isAuthenticated ? '/recipes' : '/register'),
    },
    {
      icon: <Event sx={{ fontSize: 40, color: theme.palette.error.main }} />,
      title: 'Memory Timeline',
      description: 'Create and share your dining memories',
      action: () => navigate(isAuthenticated ? '/feed' : '/register'),
    },
  ];

  return (
    <Box>
      {/* Hero Section */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
          color: 'white',
          py: 8,
          textAlign: 'center',
        }}
      >
        <Container maxWidth="md">
          <Typography variant="h2" component="h1" gutterBottom>
            Welcome to LocalEat
          </Typography>
          <Typography variant="h5" component="h2" gutterBottom sx={{ mb: 4 }}>
            The Ultimate Food Social Media Platform
          </Typography>
          <Typography variant="body1" sx={{ mb: 4, fontSize: '1.2rem' }}>
            Connect with fellow foodies, discover amazing restaurants, share your culinary adventures,
            and become part of a vibrant food community!
          </Typography>
          {!isAuthenticated ? (
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button
                variant="contained"
                size="large"
                sx={{
                  backgroundColor: 'white',
                  color: theme.palette.primary.main,
                  '&:hover': {
                    backgroundColor: 'rgba(255,255,255,0.9)',
                  },
                }}
                onClick={() => navigate('/register')}
              >
                Join LocalEat
              </Button>
              <Button
                variant="outlined"
                size="large"
                sx={{
                  borderColor: 'white',
                  color: 'white',
                  '&:hover': {
                    borderColor: 'white',
                    backgroundColor: 'rgba(255,255,255,0.1)',
                  },
                }}
                onClick={() => navigate('/login')}
              >
                Sign In
              </Button>
            </Box>
          ) : (
            <Button
              variant="contained"
              size="large"
              sx={{
                backgroundColor: 'white',
                color: theme.palette.primary.main,
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.9)',
                },
              }}
              onClick={() => navigate('/feed')}
            >
              Go to Feed
            </Button>
          )}
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography variant="h3" component="h2" textAlign="center" gutterBottom>
          Discover Amazing Features
        </Typography>
        <Typography
          variant="body1"
          textAlign="center"
          color="text.secondary"
          sx={{ mb: 6 }}
        >
          Everything you need for your food journey in one place
        </Typography>

        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: theme.shadows[8],
                  },
                }}
                onClick={feature.action}
              >
                <CardContent sx={{ flexGrow: 1, textAlign: 'center', p: 3 }}>
                  <Box sx={{ mb: 2 }}>
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" component="h3" gutterBottom>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* CTA Section */}
      <Box
        sx={{
          backgroundColor: theme.palette.grey[100],
          py: 8,
          textAlign: 'center',
        }}
      >
        <Container maxWidth="md">
          <Typography variant="h4" component="h2" gutterBottom>
            Ready to Start Your Food Journey?
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Join thousands of food lovers already sharing their culinary adventures
          </Typography>
          {!isAuthenticated && (
            <Button
              variant="contained"
              size="large"
              color="primary"
              onClick={() => navigate('/register')}
            >
              Get Started Today
            </Button>
          )}
        </Container>
      </Box>
    </Box>
  );
};

export default Home;
