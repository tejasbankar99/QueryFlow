require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { analyzeTicket } = require('./services/aiService');

const app = express();
const server = http.createServer(app);

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
const io = new Server(server, {
  cors: {
    origin: frontendUrl.split(','),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(cors({ origin: frontendUrl.split(','), credentials: true }));
app.use(express.json());

io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on('join:ticket', (ticketId) => {
    socket.join(`ticket:${ticketId}`);
  });

  socket.on('leave:ticket', (ticketId) => {
    socket.leave(`ticket:${ticketId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

app.get('/health', (_req, res) => {
  res.json({
    status: 'UP',
    service: 'queryflow-ai-realtime',
    provider: process.env.AI_PROVIDER || 'mock',
  });
});

app.post('/api/ai/analyze', async (req, res) => {
  try {
    const { title, description, customerName } = req.body || {};
    if (!title || !description) {
      return res.status(400).json({ error: 'title and description are required' });
    }
    const result = await analyzeTicket({ title, description, customerName });
    res.json(result);
  } catch (err) {
    console.error('[AI Analyze Error]', err);
    res.status(500).json({ error: 'Failed to analyze ticket' });
  }
});

app.post('/api/events/emit', (req, res) => {
  const { event, payload } = req.body || {};
  if (!event) {
    return res.status(400).json({ error: 'event name is required' });
  }
  io.emit(event, payload || {});
  if (payload && payload.ticketId) {
    io.to(`ticket:${payload.ticketId}`).emit(event, payload);
  }
  res.json({ emitted: true, event });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`QueryFlow AI & Real-time Service running on http://localhost:${PORT}`);
});
