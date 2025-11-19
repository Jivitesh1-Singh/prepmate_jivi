# PrepMate Setup Guide

## Prerequisites

- **Node.js** (v16 or higher)
- **MongoDB** (running locally or cloud instance)
- **AWS Account** (for S3 resume uploads)
- **Git** (for cloning repository)

## Installation

### 1. Clone Repository
```bash
git clone <repository-url>
cd PrepMate_01
```

### 2. Backend Setup

#### Install Dependencies
```bash
cd Backend
npm install
```

#### Environment Variables
Create a `.env` file in the Backend directory:

```env
# MongoDB Connection
MONGO_URI=mongodb://localhost:27017/prepmate

# JWT Secret (change this in production!)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_S3_BUCKET=your-s3-bucket-name

# Frontend URL (for CORS) - Updated for React
FRONTEND_URL=http://localhost:5173

# Server Port
PORT=5001
```

#### Start MongoDB
```bash
# On macOS with Homebrew
brew services start mongodb-community

# On Ubuntu/Debian
sudo systemctl start mongod

# Or use MongoDB Atlas (cloud)
```

#### Start Backend Server
```bash
cd Backend
npm run dev
```
Backend will start on http://localhost:5001

### 3. Frontend Setup (React)

#### Install Dependencies
```bash
cd prep-mate
npm install
```

#### Environment Variables
Create a `.env` file in the prep-mate directory:

```env
VITE_API_BASE_URL=http://localhost:5001
```

#### Start Development Server
```bash
cd prep-mate
npm run dev
```
Frontend will start on http://localhost:5173

## Access Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5001
- **Landing Page**: http://localhost:5173
- **Signup/Login**: http://localhost:5173/signup

## AWS S3 Setup (for Resume Uploads)

### 1. Create S3 Bucket

- Go to AWS S3 Console
- Create a new bucket with a unique name
- Set region (should match AWS_REGION in .env)
- Configure bucket permissions (public read for uploaded files)

### 2. Create IAM User

- Go to AWS IAM Console
- Create a new user with programmatic access
- Attach policy for S3 access:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::your-bucket-name/*"
    }
  ]
}
```

### 3. Get Access Keys

- Copy the Access Key ID and Secret Access Key
- Add them to your `.env` file

## Testing the Application

### 1. Test Authentication

- Go to signup page
- Create a new account
- Try logging in with the same credentials
- Check if you're redirected to dashboard

### 2. Test Profile Management

- Update your profile information
- Upload a resume file
- Add resume text
- Verify data is saved

### 3. Test Navigation

- Navigate between dashboard, profile, and history
- Test logout functionality
- Verify authentication protection on protected pages

## Common Issues & Solutions

### 1. CORS Errors

- Make sure FRONTEND_URL in .env matches your frontend server
- Check if backend is running on correct port
- Verify CORS configuration in server.js

### 2. MongoDB Connection Issues

- Ensure MongoDB is running
- Check MONGO_URI format
- Verify network access if using cloud MongoDB

### 3. AWS S3 Upload Failures

- Verify AWS credentials are correct
- Check S3 bucket permissions
- Ensure bucket region matches AWS_REGION

### 4. Authentication Issues

- Check JWT_SECRET is set
- Verify token is being sent in Authorization header
- Check if token is expired

## API Endpoints

### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user (protected)

### User Profile

- `GET /api/user/me` - Get user profile (protected)
- `PUT /api/user/me` - Update user profile (protected)
- `POST /api/user/resume/text` - Save resume text (protected)
- `POST /api/user/resume/file` - Upload resume file (protected)
- `GET /api/user/history` - Get interview history (protected)

### Interviews

- `GET /api/interviews/:id` - Get interview details (protected)

## Security Notes

- Change JWT_SECRET in production
- Use HTTPS in production
- Implement rate limiting
- Add input validation
- Use environment variables for all secrets
- Regularly rotate AWS access keys

## Next Steps

- Implement interview functionality
- Add question bank
- Implement AI feedback system
- Add progress tracking
- Implement user analytics
- Add admin panel
