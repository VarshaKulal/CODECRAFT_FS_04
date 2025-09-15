// backend/server.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

// Routes & Models
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);

// ===== Middleware =====
app.use(express.json());
app.use(
  cors({
    origin: [
      'http://localhost:5500', // VSCode Live Server
      'http://127.0.0.1:5500',
      'http://localhost:3000' // React/other frontend
    ],
    credentials: true
  })
);

// ===== API Routes =====
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);

// Serve static files (optional frontend build placed inside backend/public)
app.use(express.static(path.join(__dirname, 'public')));

// ===== Socket.IO Setup =====
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:5500',
      'http://127.0.0.1:5500',
      'http://localhost:3000'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Track online users in memory (userId → { username, sockets })
const onlineUsers = new Map();

// Middleware to check JWT on socket connection
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.data.userId = payload.id;
      socket.data.username = payload.username;
    }
    return next();
  } catch (err) {
    return next(); // allow anonymous
  }
});

// ===== Socket Events =====
io.on('connection', (socket) => {
  console.log('🔌 Socket connected:', socket.id, socket.data.username || '(anon)');

  // Store user when connected
  if (socket.data.userId) {
    const uid = socket.data.userId.toString();
    const username = socket.data.username || uid;

    const userEntry = onlineUsers.get(uid) || { username, sockets: new Set() };
    userEntry.sockets.add(socket.id);
    onlineUsers.set(uid, userEntry);

    // Emit list of online users with both id + username
    const userList = Array.from(onlineUsers.entries()).map(([id, u]) => ({
      id,
      username: u.username
    }));
    io.emit('onlineUsers', userList);
  }

  // Join chat room
  socket.on('joinRoom', async ({ roomId }) => {
    socket.join(roomId);
    try {
      const history = await Message.find({ room: roomId })
        .sort({ createdAt: 1 })
        .limit(200)
        .populate('sender', 'username');
      socket.emit('roomHistory', history);
    } catch (err) {
      console.error('Error fetching room history:', err.message);
    }
  });

  // Send message (room or private)
  socket.on('sendMessage', async ({ roomId, content, to, isPrivate }) => {
    try {
      const senderId = socket.data.userId;
      if (!senderId) return socket.emit('error', 'Not authenticated');

      const msg = await Message.create({
        content,
        sender: senderId,
        room: roomId || null,
        to: to || null,
        isPrivate: !!isPrivate
      });
      const populated = await msg.populate('sender', 'username');

      if (isPrivate && to) {
        // private message: send to receiver + sender
        const recEntry = onlineUsers.get(to.toString());
        if (recEntry) {
          recEntry.sockets.forEach((sid) =>
            io.to(sid).emit('newPrivateMessage', populated)
          );
        }
        socket.emit('newPrivateMessage', populated);
      } else if (roomId) {
        // room message
        io.to(roomId).emit('newMessage', populated);
      }
    } catch (err) {
      console.error('Error sending message:', err.message);
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('❌ Socket disconnected:', socket.id);

    if (socket.data.userId) {
      const uid = socket.data.userId.toString();
      const userEntry = onlineUsers.get(uid);

      if (userEntry) {
        userEntry.sockets.delete(socket.id);
        if (userEntry.sockets.size === 0) {
          onlineUsers.delete(uid);
          io.emit('userOffline', uid);
        } else {
          onlineUsers.set(uid, userEntry);
        }
      }
    }

    // Emit updated users list
    const userList = Array.from(onlineUsers.entries()).map(([id, u]) => ({
      id,
      username: u.username
    }));
    io.emit('onlineUsers', userList);
  });
});

// ===== Database & Server Start =====
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  })
  .then(() => {
    console.log('✅ MongoDB connected');
    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => console.error('❌ Mongo connection error:', err.message));
