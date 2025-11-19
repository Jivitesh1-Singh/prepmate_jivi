#!/bin/bash

echo "🚀 Starting PrepMate Application..."
echo "=================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first:"
    echo "   macOS: brew services start mongodb-community"
    echo "   Ubuntu: sudo systemctl start mongod"
    echo "   Or use MongoDB Atlas (cloud)"
    echo ""
fi

# Start backend
echo "🔧 Starting backend server..."
cd Backend

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  No .env file found. Creating a template..."
    cat > .env << EOF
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
EOF
    echo "📝 .env file created. Please update with your actual values."
    echo "   Press Enter to continue with default values..."
    read
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    npm install
fi

# Check if port 5001 is already in use
if lsof -Pi :5001 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "⚠️  Port 5001 is already in use"
    echo "   Checking if backend is already running..."
    if curl -s http://localhost:5001/ping > /dev/null 2>&1; then
        echo "✅ Backend is already running on port 5001"
        BACKEND_PID=""
        SKIP_BACKEND_START=true
    else
        echo "❌ Port 5001 is occupied by another process"
        echo "   Killing existing process on port 5001..."
        kill $(lsof -ti:5001) 2>/dev/null
        sleep 2
        SKIP_BACKEND_START=false
    fi
else
    SKIP_BACKEND_START=false
fi

# Start backend in background (if needed)
if [ "$SKIP_BACKEND_START" = false ]; then
    echo "🚀 Starting backend on http://localhost:5001"
    npm run dev &
    BACKEND_PID=$!
else
    BACKEND_PID=""
fi

# Wait a bit for backend to start (only if we started it)
if [ "$SKIP_BACKEND_START" = false ]; then
    echo "⏳ Waiting for backend to initialize..."
    sleep 5
fi

# Test backend with retries
echo "🧪 Testing backend API..."
MAX_RETRIES=5
RETRY_COUNT=0
BACKEND_READY=false

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -s http://localhost:5001/ping > /dev/null 2>&1; then
        echo "✅ Backend is running successfully!"
        BACKEND_READY=true
        break
    else
        RETRY_COUNT=$((RETRY_COUNT + 1))
        if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
            echo "   Retrying... ($RETRY_COUNT/$MAX_RETRIES)"
            sleep 2
        fi
    fi
done

if [ "$BACKEND_READY" = false ]; then
    echo "❌ Backend failed to start after $MAX_RETRIES attempts."
    echo "   Check the logs above for errors."
    echo "   Common issues:"
    echo "   - MongoDB not running or wrong MONGO_URI"
    echo "   - Port 5001 already in use (try: kill \$(lsof -ti:5001))"
    echo "   - Missing dependencies (run: cd Backend && npm install)"
    if [ -n "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null
    fi
    exit 1
fi

# Start frontend (React)
echo ""
echo "🌐 Starting React frontend..."
cd ../prep-mate

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    npm install
fi

# Check if .env exists for frontend
if [ ! -f .env ]; then
    echo "📝 Creating frontend .env file..."
    echo "VITE_API_BASE_URL=http://localhost:5001" > .env
fi

echo "🚀 Starting React frontend on http://localhost:5173"
npm run dev &
FRONTEND_PID=$!

# Wait a bit for frontend to start
sleep 5

echo ""
echo "🎉 PrepMate is now running!"
echo "=================================="
echo "🌐 Frontend: http://localhost:5173"
echo "🔧 Backend:  http://localhost:5001"
echo "📚 API Docs: http://localhost:5001/ping"
echo ""
echo "💡 To stop the application, press Ctrl+C"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Stopping PrepMate..."
    if [ -n "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null
    fi
    if [ -n "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null
    fi
    echo "✅ Application stopped."
    exit 0
}

# Set trap to cleanup on exit
trap cleanup SIGINT SIGTERM

# Keep script running
wait
