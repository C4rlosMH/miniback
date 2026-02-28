const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
});

// Rooms en memoria
let rooms = {};
let roomIndex = 1;

// Bucket por hora (frecuencia implícita)
function getBucket() {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 24) return "evening";
  return "night";
}

function assignRoom(socket) {
  const bucket = getBucket();

  // Buscar room disponible en ese bucket
  for (let roomId in rooms) {
    if (roomId.startsWith(bucket) && rooms[roomId] < 5) {
      rooms[roomId]++;
      socket.join(roomId);
      socket.roomId = roomId;
      return;
    }
  }

  // Crear nueva
  const newRoom = `${bucket}-room-${roomIndex++}`;
  rooms[newRoom] = 1;
  socket.join(newRoom);
  socket.roomId = newRoom;
}

io.on("connection", (socket) => {
  console.log("Conectado:", socket.id);

  assignRoom(socket);

  socket.on("pulse", (data) => {
    socket.to(socket.roomId).emit("resonance", {
      intensity: data?.intensity || 1,
    });
  });

  socket.on("disconnect", () => {
    const roomId = socket.roomId;
    if (roomId && rooms[roomId]) {
      rooms[roomId]--;
      if (rooms[roomId] <= 0) delete rooms[roomId];
    }
    console.log("Desconectado:", socket.id);
  });
});

server.listen(3000, () => {
  console.log("Nebula server running on port 3000");
});