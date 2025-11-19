# PrepMate Quick Start Guide

## 🚀 For Teammates (After Pulling from GitHub)

If you just pulled this repository from GitHub, follow these steps to get the app running on your local machine:

### Prerequisites
- Node.js (v16 or higher) - [Download here](https://nodejs.org/)
- MongoDB (local or cloud) - [Download here](https://www.mongodb.com/try/download/community)
- Git (to pull the repository)

### Step 1: Clone and Navigate
```bash
git clone <repository-url>
cd PrepMate_01
```

### Step 2: Install Dependencies
```bash
# Install backend dependencies
cd Backend
npm install

# Install frontend dependencies
cd ../prep-mate
npm install
```

### Step 3: Environment Setup
```bash
# Backend environment
cd ../Backend
cp .env.example .env
# Edit .env file with your MongoDB connection string and API keys

# Frontend environment
cd ../prep-mate
cp .env.example .env
# Edit .env file with your backend URL (usually http://localhost:5001)
```

### Step 4: Start MongoDB
Make sure MongoDB is running on your system:
```bash
# On macOS with Homebrew
brew services start mongodb-community

# On Windows
# Start MongoDB service from Services panel

# On Linux
sudo systemctl start mongod
```

### Step 5: Start the Application
**Option A: One Command (Recommended)**
```bash
cd /path/to/PrepMate_01
chmod +x start-app.sh
./start-app.sh
```

**Option B: Manual Start**
```bash
# Terminal 1 - Backend
cd Backend
npm run dev

# Terminal 2 - Frontend
cd prep-mate
npm run dev
```

### Step 6: Access the App
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5001

### Step 7: Test the App
1. Go to http://localhost:5173
2. Click "Get Started"
3. Sign up with any email/password
4. Upload a resume (optional)
5. Start an interview
6. Answer questions and get AI feedback

### Troubleshooting

**Port Already in Use:**
```bash
# Kill processes using ports 5001 and 5173
lsof -ti:5001 | xargs kill -9
lsof -ti:5173 | xargs kill -9
```

**MongoDB Connection Issues:**
- Check if MongoDB is running: `brew services list | grep mongodb`
- Verify connection string in `Backend/.env`
- Try connecting with MongoDB Compass

**CORS Errors:**
- Ensure `FRONTEND_URL` in `Backend/.env` matches your frontend URL
- Check that both servers are running on correct ports

**Missing Dependencies:**
```bash
# Reinstall all dependencies
cd Backend && rm -rf node_modules && npm install
cd ../prep-mate && rm -rf node_modules && npm install
```

### Environment Variables Needed

**Backend (.env):**
```
MONGODB_URI=mongodb://localhost:27017/prepmate
JWT_SECRET=your-secret-key
GEMINI_API_KEY=your-gemini-api-key
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1
AWS_BUCKET_NAME=your-s3-bucket
FRONTEND_URL=http://localhost:5173
```

**Frontend (.env):**
```
VITE_API_BASE_URL=http://localhost:5001
```

### Need Help?
- Check the console for error messages
- Verify all environment variables are set
- Ensure MongoDB is running and accessible
- Check that both frontend and backend servers are running

---

## 🚀 Get Running in 5 Minutes

### Step 1: Prerequisites
Make sure you have these installed:
- **Node.js** (v16+) - [Download here](https://nodejs.org/)
- **MongoDB** - [Download here](https://www.mongodb.com/try/download/community) or use [MongoDB Atlas](https://www.mongodb.com/atlas) (cloud)

### Step 2: Clone & Setup
```bash
# Clone the repository
git clone <repository-url>
cd PrepMate_01

# Make the startup script executable
chmod +x start-app.sh
```

### Step 3: One Command Start
```bash
# This does everything automatically
./start-app.sh
```

**That's it!** The app will be running at http://localhost:5173

---

## 🔧 Manual Setup (If you prefer step-by-step)

### Backend Setup
```bash
cd Backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URL and other settings
npm run dev
```

### Frontend Setup (New Terminal)
```bash
cd prep-mate
npm install
npm run dev
```

### Access
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:5001

---

## 🐛 Common Issues & Solutions

### "Port already in use"
```bash
# Kill processes using ports 5001 and 5173
lsof -ti:5001 | xargs kill -9
lsof -ti:5173 | xargs kill -9
```

### "MongoDB not running"
```bash
# On macOS
brew services start mongodb-community

# On Ubuntu
sudo systemctl start mongod

# Or use MongoDB Atlas (cloud) - just update MONGO_URI in .env
```

### "CORS errors"
- Make sure backend is running on port 5001
- Make sure frontend is running on port 5173
- Check that `FRONTEND_URL=http://localhost:5173` in Backend/.env

### "Module not found"
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 📱 What You'll See

1. **Landing Page** - Interactive hero with animations
2. **Signup/Login** - Create account or sign in
3. **Dashboard** - Your stats and recent interviews
4. **Interview** - Start a mock interview with AI
5. **Profile** - Upload resume and manage settings
6. **History** - View past interview results

---

## 🎯 Test the App

1. Go to http://localhost:5173
2. Click "Get Started" 
3. Sign up with any email/password
4. Upload a resume (optional)
5. Start an interview
6. Answer questions and get AI feedback

---

## 🛑 Stop the App

Press `Ctrl+C` in the terminal where you ran `./start-app.sh`

Or manually:
```bash
# Kill backend
pkill -f "node server.js"

# Kill frontend
pkill -f "vite"
```

---

## 📞 Need Help?

- Check the [SETUP.md](./SETUP.md) for detailed setup
- Check the [DEVELOPMENT.md](./DEVELOPMENT.md) for development info
- Open an issue on GitHub if you're stuck
