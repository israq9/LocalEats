import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Box,
  Badge,
  useTheme,
  useMediaQuery,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Home,
  Restaurant,
  Event,
  Chat,
  People,
  MenuBook,
  EmojiEvents,
  AdminPanelSettings,
  Notifications,
  Search,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, logout, isAuthenticated, isAdmin, isRestaurant } = useAuth();
  
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifAnchorEl, setNotifAnchorEl] = useState(null);
  const [notifications] = useState([]);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleProfileMenuClose();
    navigate('/');
  };

  const handleNotifOpen = (event) => {
    setNotifAnchorEl(event.currentTarget);
  };

  const handleNotifClose = () => {
    setNotifAnchorEl(null);
  };

  const menuItems = [
    { text: 'Home', icon: <Home />, path: '/' },
    { text: 'Feed', icon: <Home />, path: '/feed', auth: true },
    { text: 'Restaurants', icon: <Restaurant />, path: '/restaurants' },
    { text: 'Bookings', icon: <Event />, path: '/bookings', auth: true },
    { text: 'Challenges', icon: <EmojiEvents />, path: '/challenges', auth: true },
    { text: 'Contests', icon: <EmojiEvents />, path: '/contests', auth: true },
    { text: 'Chat', icon: <Chat />, path: '/chat', auth: true },
    // Menu available for all authenticated users. Restaurants will manage; others view-only.
    { text: 'Menu', icon: <MenuBook />, path: '/menu', auth: true },
    { text: 'Memories', icon: <Event />, path: '/memories', auth: true },
    { text: 'Allergies', icon: <Search />, path: '/allergies', auth: true },
    // Taste Buddies only for non-restaurant users
    ...(!isRestaurant ? [{ text: 'Taste Buddies', icon: <People />, path: '/taste-buddies', auth: true }] : []),
    { text: 'Recipes', icon: <MenuBook />, path: '/recipes', auth: true },
  ];

  if (isAdmin) {
    menuItems.push({ text: 'Admin Panel', icon: <AdminPanelSettings />, path: '/admin', auth: true });
  }

  const filteredMenuItems = menuItems.filter(item => !item.auth || isAuthenticated);

  const renderDesktopNav = () => (
    <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
      {filteredMenuItems.map((item) => (
        <Button
          key={item.path}
          color="inherit"
          onClick={() => navigate(item.path)}
          sx={{
            color: location.pathname === item.path ? theme.palette.primary.main : 'inherit',
            fontWeight: location.pathname === item.path ? 'bold' : 'normal',
          }}
        >
          {item.text}
        </Button>
      ))}
    </Box>
  );

  const renderMobileDrawer = () => (
    <Drawer
      anchor="left"
      open={mobileDrawerOpen}
      onClose={() => setMobileDrawerOpen(false)}
    >
      <Box sx={{ width: 250 }} role="presentation">
        <List>
          {filteredMenuItems.map((item) => (
            <ListItem
              button
              key={item.path}
              onClick={() => {
                navigate(item.path);
                setMobileDrawerOpen(false);
              }}
              sx={{
                backgroundColor: location.pathname === item.path ? theme.palette.action.selected : 'transparent',
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItem>
          ))}
        </List>
      </Box>
    </Drawer>
  );

  return (
    <>
      <AppBar position="sticky" sx={{ backgroundColor: 'white', color: 'text.primary' }}>
        <Toolbar>
          {isMobile && (
            <IconButton
              edge="start"
              color="inherit"
              onClick={() => setMobileDrawerOpen(true)}
              sx={{ mr: 2 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          
          <Typography
            variant="h6"
            component="div"
            sx={{
              flexGrow: 0,
              fontWeight: 'bold',
              color: theme.palette.primary.main,
              cursor: 'pointer',
            }}
            onClick={() => navigate('/')}
          >
            LocalEat
          </Typography>

          <Box sx={{ flexGrow: 1 }} />

          {!isMobile && renderDesktopNav()}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {isAuthenticated ? (
              <>
                <IconButton color="inherit" onClick={handleNotifOpen} aria-label="notifications" aria-controls={Boolean(notifAnchorEl) ? 'notif-menu' : undefined} aria-haspopup="true" aria-expanded={Boolean(notifAnchorEl) ? 'true' : undefined}>
                  <Badge badgeContent={notifications.length} color="error" max={99} invisible={notifications.length === 0}>
                    <Notifications />
                  </Badge>
                </IconButton>
                <IconButton onClick={handleProfileMenuOpen}>
                  <Avatar
                    src={user?.profilePicture}
                    alt={user?.name}
                    sx={{ width: 32, height: 32 }}
                  >
                    {user?.name?.charAt(0)}
                  </Avatar>
                </IconButton>
              </>
            ) : (
              <>
                <Button color="inherit" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => navigate('/register')}
                >
                  Sign Up
                </Button>
              </>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {renderMobileDrawer()}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleProfileMenuClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <MenuItem onClick={() => { navigate('/profile'); handleProfileMenuClose(); }}>
          My Profile
        </MenuItem>
        <MenuItem onClick={() => { navigate('/bookings'); handleProfileMenuClose(); }}>
          My Bookings
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          Logout
        </MenuItem>
      </Menu>

      <Menu
        anchorEl={notifAnchorEl}
        id="notif-menu"
        open={Boolean(notifAnchorEl)}
        onClose={handleNotifClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        {notifications.length === 0 ? (
          <MenuItem disabled>No new notifications</MenuItem>
        ) : (
          notifications.slice(0, 10).map((n, idx) => (
            <MenuItem key={idx} onClick={handleNotifClose}>{n.text || 'Notification'}</MenuItem>
          ))
        )}
      </Menu>
    </>
  );
};

export default Navbar;
