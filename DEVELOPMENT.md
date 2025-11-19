# PrepMate Development Guide

## Quick Start for Developers

### Prerequisites
- Node.js (v16+)
- MongoDB
- Git

### One-Command Setup
```bash
# Clone and start everything
git clone <repository-url>
cd PrepMate_01
chmod +x start-app.sh
./start-app.sh
```

This will:
- Install backend dependencies
- Install frontend dependencies  
- Start MongoDB (if running)
- Start backend server (port 5001)
- Start React frontend (port 5173)
- Open http://localhost:5173

##  Development Workflow

### Backend Development
```bash
cd Backend
npm run dev  # Starts with nodemon (auto-restart)
```

### Frontend Development  
```bash
cd prep-mate
npm run dev  # Starts Vite dev server with HMR
```

### Production Build
```bash
cd prep-mate
npm run build    # Creates optimized build
npm run preview  # Preview production build
```

## Project Structure

```
PrepMate_01/
├── Backend/                 # Node.js API
│   ├── controllers/        # Route handlers
│   ├── models/            # MongoDB schemas  
│   ├── routes/            # API endpoints
│   ├── middleware/        # Auth, validation
│   └── services/          # AI, S3 services
├── prep-mate/             # React Frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route components
│   │   ├── context/       # Auth context
│   │   ├── services/      # API calls
│   │   └── styles/        # CSS files
│   ├── public/            # Static assets
│   └── dist/              # Production build
└── start-app.sh           # One-command startup
```

## Key Technologies

### Frontend
- **React 18** - Component library
- **Vite** - Build tool & dev server
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Context API** - State management

### Backend  
- **Node.js** - Runtime
- **Express** - Web framework
- **MongoDB** - Database
- **JWT** - Authentication
- **AWS S3** - File storage

## API Endpoints

### Authentication
- `POST /api/auth/register` - Sign up
- `POST /api/auth/login` - Sign in
- `GET /api/auth/me` - Current user

### User Management
- `GET /api/user/me` - Profile
- `PUT /api/user/me` - Update profile
- `GET /api/user/dashboard` - Dashboard data
- `GET /api/user/history` - Interview history

### Interviews
- `POST /api/interviews/start-ai` - Start interview
- `GET /api/interviews/:id` - Get interview
- `POST /api/interviews/:id/save-answer` - Save answer
- `POST /api/interviews/:id/submit` - Submit interview

## Environment Setup

### Backend (.env)
```env
MONGO_URI=mongodb://localhost:27017/prepmate
JWT_SECRET=your-jwt-secret
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_S3_BUCKET=your-bucket
FRONTEND_URL=http://localhost:5173
PORT=5001
```

### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:5001
```

## Frontend Architecture

### Components
- **Navigation** - Top navigation bar
- **ActionButton** - Styled buttons
- **MessageToast** - Notifications
- **TopicCard** - Topic selection
- **StatusBadge** - Status indicators

### Pages
- **Landing** - Home page
- **Signup** - Authentication
- **Dashboard** - User dashboard
- **Interview** - Interview interface
- **History** - Interview history
- **Profile** - User profile

### Context
- **AuthContext** - Authentication state
- **useAuth** - Auth hook

## Deployment

### Frontend (Static)
```bash
cd prep-mate
npm run build
# Deploy dist/ folder to Vercel, Netlify, etc.
```

### Backend (Server)
```bash
cd Backend
npm start
# Deploy to Heroku, AWS, etc.
```

## Common Issues

### CORS Errors
- Check `FRONTEND_URL` in backend `.env`
- Ensure frontend runs on port 5173

### MongoDB Connection
- Start MongoDB: `brew services start mongodb-community`
- Check `MONGO_URI` in backend `.env`

### Build Errors
- Clear cache: `npm run build -- --force`
- Delete `node_modules` and reinstall

## Code Style

### React Components
- Use functional components with hooks
- Export as default
- Use descriptive names
- Add PropTypes or TypeScript

### API Calls
- Use centralized API service (`src/services/api.js`)
- Handle errors gracefully
- Show loading states

### CSS
- Use CSS modules or styled-components
- Follow BEM methodology
- Mobile-first responsive design

## Testing

### Frontend Testing
```bash
cd prep-mate
npm test  # Run tests
```

### Backend Testing
```bash
cd Backend
npm test  # Run tests
```

## Resources

- [React Documentation](https://react.dev/)
- [Vite Guide](https://vitejs.dev/guide/)
- [Express.js Guide](https://expressjs.com/)
- [MongoDB Guide](https://docs.mongodb.com/)

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request
