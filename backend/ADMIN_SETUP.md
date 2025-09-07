# Admin System Setup Guide

## Overview
This guide explains how to set up and use the admin system for LocalEats platform.

## Default Admin User

### Creating the Default Admin
Run the following command to create the default admin user:

```bash
npm run seed-admin
```

### Default Admin Credentials
- **Email**: `admin@le.com`
- **Password**: `niloy`
- **User Type**: `admin`

⚠️ **Important**: Change the password immediately after first login!

## Admin Features

### 1. User Management
- View all users with pagination and search
- Filter users by type (foodie, restaurant, admin)
- Filter users with pending role approvals
- Update user roles
- Approve/reject role requests
- Manage account status (active, suspended, banned)
- Verify/unverify users
- Delete users

### 2. Role Approval System
The system supports three user types with admin approval:
- **foodie**: Regular users (auto-approved during registration)
- **restaurant**: Restaurant owners (requires admin approval)
- **admin**: System administrators (requires admin approval)

**Role Approval Process:**
1. Users register with their desired role
2. Foodie roles are automatically approved
3. Restaurant and admin roles require admin approval
4. Admin can approve or reject role requests
5. Users with pending approvals have limited access until approved

### 3. Admin Dashboard
- View platform statistics
- Monitor user activity
- Track user registrations
- View pending role approvals count

## API Endpoints

### Authentication Required
All admin endpoints require authentication with a valid JWT token.

### Admin Endpoints

#### Get All Users
```
GET /api/admin/users
Query Parameters:
- page: Page number (default: 1)
- limit: Users per page (default: 10)
- userType: Filter by user type (foodie, restaurant, admin)
- search: Search by name or email
- pendingApproval: Filter users with pending role approvals (true/false)
```

#### Get User by ID
```
GET /api/admin/users/:id
```

#### Update User Role
```
PUT /api/admin/users/:id/role
Body: { "userType": "foodie" | "restaurant" | "admin" }
```

#### Approve User Role Request
```
PUT /api/admin/users/:id/approve-role
```

#### Reject User Role Request
```
PUT /api/admin/users/:id/reject-role
Body: { "reason": "Optional rejection reason" }
```

#### Update Account Status
```
PUT /api/admin/users/:id/status
Body: { "accountStatus": "active" | "suspended" | "banned" }
```

#### Verify User
```
PUT /api/admin/users/:id/verify
Body: { "verified": true | false }
```

#### Delete User
```
DELETE /api/admin/users/:id
```

#### Get Dashboard Stats
```
GET /api/admin/dashboard
```

## Security Features

### 1. Role-Based Access Control
- Only admin users can access admin endpoints
- Admins cannot change their own role or status
- Only one admin user is allowed by default

### 2. Account Status Validation
- Inactive or suspended users cannot authenticate
- Real-time status checking in authentication middleware

### 3. Input Validation
- All user inputs are validated
- SQL injection protection through Mongoose
- XSS protection through input sanitization

## Usage Examples

### 1. Login as Admin
```javascript
const response = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@le.com',
    password: 'niloy'
  })
});
const { token } = await response.json();
```

### 2. Get All Users
```javascript
const response = await fetch('/api/admin/users?page=1&limit=10', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const users = await response.json();
```

### 3. Change User Role
```javascript
const response = await fetch('/api/admin/users/USER_ID/role', {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ userType: 'restaurant' })
});
```

### 4. Approve User Role Request
```javascript
const response = await fetch('/api/admin/users/USER_ID/approve-role', {
  method: 'PUT',
  headers: { 'Authorization': `Bearer ${token}` }
});
```

### 5. Reject User Role Request
```javascript
const response = await fetch('/api/admin/users/USER_ID/reject-role', {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ reason: 'Insufficient documentation provided' })
});
```

### 6. Get Users with Pending Approvals
```javascript
const response = await fetch('/api/admin/users?pendingApproval=true', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

## Frontend Integration

### Admin Panel Component
Create an admin panel component that:
1. Authenticates admin users
2. Displays user management interface
3. Shows dashboard statistics
4. Provides role management controls

### Example Admin Panel Structure
```
src/pages/Admin/
├── AdminPanel.js (Main admin dashboard)
├── UserManagement.js (User list and controls)
├── Dashboard.js (Statistics and charts)
└── components/
    ├── UserTable.js
    ├── RoleSelector.js
    └── StatusToggle.js
```

## Environment Variables

Make sure these environment variables are set:
```
JWT_SECRET=your_jwt_secret_key
MONGODB_URI=your_mongodb_connection_string
```

## Troubleshooting

### Common Issues

1. **Admin user not created**
   - Check MongoDB connection
   - Verify environment variables
   - Run `npm run seed-admin` again

2. **Access denied errors**
   - Ensure user is logged in as admin
   - Check JWT token validity
   - Verify user account status

3. **Role update fails**
   - Check if trying to change own role
   - Verify user exists
   - Ensure valid user type

## Security Best Practices

1. **Change default password** immediately
2. **Use strong JWT secrets**
3. **Implement rate limiting** for admin endpoints
4. **Log admin actions** for audit trails
5. **Regular security updates**
6. **Monitor admin access** patterns

## Support

For issues or questions about the admin system, please check:
1. Server logs for error messages
2. Database connection status
3. Environment variable configuration
4. JWT token validity
