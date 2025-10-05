const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const agentRoutes = require('./routes/agents');
const messageRoutes = require('./routes/messages');

// Import socket handler
const socketHandler = require('./socket/socketHandler');

// Import database config
const { connectMongoDB, initSQLite } = require('./config/database');

const app = express();
const server = http.createServer(app);

const ALLOWED_ORIGINS = [
   process.env.CORS_ORIGIN || 'http://localhost:3000',
   'http://localhost:5173'
];
const io = socketio(server, {
   cors: {
     origin: ALLOWED_ORIGINS,
     methods: ['GET', 'POST'],
     credentials: true
   }
});

// Middleware
const corsOptions = {
   origin: ALLOWED_ORIGINS,
   methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
   allowedHeaders: ['Content-Type','Authorization'],
   credentials: true
};
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/messages', messageRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Socket.io handling
socketHandler(io);

// Initialize databases and start server
async function startServer() {
  try {
    // Initialize databases
    await initSQLite();
    await connectMongoDB();
    
    const PORT = process.env.PORT || 3001;
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = { app, io };