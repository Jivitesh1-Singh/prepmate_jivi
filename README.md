# PrepMate - AI-Powered Interview Preparation Platform

## Overview

PrepMate is a modern React-based interview preparation platform that simulates real technical interviews with AI-driven feedback, personalized questions, and an integrated coding environment. Built with React, Node.js, and MongoDB, it provides structured practice with detailed evaluation.

## Features

### **Landing Page**
- Interactive hero section with smooth animations
- Topic selection from multiple interview categories
- Difficulty levels: Easy, Medium, Hard
- Company-specific preparation options

### **Mock Interview System**
- **Resume Parsing**: AI extracts key points to create custom questions
- **Integrated Coding Environment**: Ace Editor with syntax highlighting
- **Real-time Interview Flow**:
  - Self-introduction
  - Warm-up questions
  - DSA problems with approach discussion
  - Code implementation with complexity analysis

### **Dashboard & Analytics**
- User statistics and progress tracking
- Recent interview history
- Performance metrics and scores
- Topic-based analytics

### **Profile Management**
- Resume upload and parsing
- Skill extraction and management
- Profile customization
- Interview history tracking

### **Modern UI/UX**
- **Dark/Light Mode**: Toggle between themes
- **Responsive Design**: Works on all devices
- **Component-based Architecture**: Reusable UI components
- **Smooth Animations**: Enhanced user experience

## Tech Stack

### Frontend
- **React 18** with Vite
- **React Router** for navigation
- **Axios** for API communication
- **Context API** for state management
- **CSS3** with custom animations

### Backend
- **Node.js** with Express
- **MongoDB** with Mongoose
- **JWT** authentication
- **AWS S3** for file storage
- **CORS** enabled for cross-origin requests

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud)
- AWS Account (for S3)

### 1. Clone Repository
```bash
git clone <repository-url>
cd PrepMate_01
```

### 2. Backend Setup
```bash
cd Backend
npm install
cp .env.example .env  # Configure your environment variables
npm run dev
```

### 3. Frontend Setup
```bash
cd prep-mate
npm install
npm run dev
```

### 4. Access Application
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:5001

## 🚀 Super Quick Start (One Command)

If you just want to get it running fast:

```bash
git clone <repository-url>
cd PrepMate_01
chmod +x start-app.sh
./start-app.sh
```

This will automatically:
- Install all dependencies
- Start MongoDB (if running)
- Start backend server
- Start React frontend
- Open http://localhost:5173

## Project Structure

```
PrepMate_01/
├── Backend/                 # Node.js/Express API
│   ├── controllers/        # Route handlers
│   ├── models/            # MongoDB schemas
│   ├── routes/            # API routes
│   ├── middleware/        # Auth & validation
│   └── services/          # External services (AI, S3)
├── prep-mate/             # React Frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route components
│   │   ├── context/       # React Context (Auth)
│   │   ├── services/      # API service layer
│   │   └── styles/        # CSS files
│   ├── public/            # Static assets
│   └── dist/              # Production build
└── old_frontend_backup.zip # Archived vanilla frontend
```

## Development

### Available Scripts

**Frontend (prep-mate/)**
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

**Backend (Backend/)**
```bash
npm run dev          # Start with nodemon
npm start            # Start production server
npm test             # Run tests
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### User Management
- `GET /api/user/me` - Get user profile
- `PUT /api/user/me` - Update profile
- `GET /api/user/dashboard` - Dashboard data
- `GET /api/user/history` - Interview history

### Interviews
- `POST /api/interviews/start-ai` - Start AI interview
- `GET /api/interviews/:id` - Get interview details
- `POST /api/interviews/:id/save-answer` - Save answer
- `POST /api/interviews/:id/submit` - Submit interview
- `DELETE /api/interviews/:id` - Delete interview

### File Upload
- `POST /api/user/resume/file` - Upload resume
- `POST /api/ai/parse-resume-preview` - Parse resume

## Environment Variables

### Backend (.env)
```env
MONGO_URI=mongodb://localhost:27017/prepmate
JWT_SECRET=your-jwt-secret
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=your-bucket-name
FRONTEND_URL=http://localhost:5173
PORT=5001
```

### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:5001
```

## Production Deployment

### Build Frontend
```bash
cd prep-mate
npm run build
```

### Deploy Backend
```bash
cd Backend
npm start
```

### Static Hosting
The `dist/` folder can be deployed to:
- **Vercel**: `vercel --prod`
- **Netlify**: Drag & drop `dist/` folder
- **AWS S3**: Upload `dist/` contents
- **GitHub Pages**: Push `dist/` to gh-pages branch

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

No license specified yet - this is still a work in progress!

## Support

For issues and questions:
- Check the [SETUP.md](./SETUP.md) for detailed setup instructions
- Review the API documentation above
- Open an issue on GitHub
