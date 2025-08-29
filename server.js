const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*' } });

const PORT = 3001;

let rooms = {};

io.on('connection', (socket) => {
  console.log('Cliente conectado:', socket.id);

  // 1. Crear sala
  socket.on('create-room', () => {
    const roomCode = 'AB12';
    rooms[roomCode] = { players: [] };
    socket.join(roomCode);
    socket.emit('room-created', { roomCode });
  });

  // 2. Unirse a sala
  socket.on('join-room', ({ roomCode, playerName }) => {
    if (!rooms[roomCode]) rooms[roomCode] = { players: [] };

    // evitar duplicados
    if (!rooms[roomCode].players.find(p => p.name === playerName)) {
      rooms[roomCode].players.push({ id: socket.id, name: playerName, score: 0 });
    }

    socket.join(roomCode);
    io.to(roomCode).emit('player-joined', { players: rooms[roomCode].players });
  });

  // 3. Lanzar pregunta
  socket.on('start-question', (q) => {
    const { roomCode } = q;
    if (!rooms[roomCode]) return;

    io.to(roomCode).emit('question-started', { question: q });

    let timeRemaining = q.timeLimit;
    const timer = setInterval(() => {
      io.to(roomCode).emit('time-update', { timeRemaining });
      if (--timeRemaining < 0) {
        clearInterval(timer);

        // puntuación simulada
        const players = rooms[roomCode].players.map(p => ({
          ...p,
          score: p.score + Math.floor(Math.random() * 30) + 5
        }));
        io.to(roomCode).emit('round-ended', { players });
      }
    }, 1000);
  });

  // 4. Respuesta del jugador (ignorada)
  socket.on('submit-answer', ({ questionId, answerIndex }) => {
    // contador o registro opcional
  });

  socket.on('disconnect', () => console.log('Cliente desconectado:', socket.id));
});

server.listen(PORT, () => console.log(`Mock server corriendo en http://localhost:${PORT}`));