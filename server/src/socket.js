// Socket.IO setup: JWT handshake, rooms and emit helpers.
//   room 'all'        -> every connected user (availability changes)
//   room 'user:<id>'  -> one user's private loan updates
//   room 'staff'      -> staff + admin (every loan update)
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { jwtSecret, clientOrigin } = require('./config');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: clientOrigin.split(','), credentials: true } });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
      || (socket.handshake.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return next(new Error('UNAUTHENTICATED'));
    try {
      const payload = jwt.verify(token, jwtSecret);
      socket.user = { id: Number(payload.sub), role: payload.role, name: payload.name };
      next();
    } catch (e) {
      next(new Error('INVALID_TOKEN'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join('all');
    socket.join(`user:${id}`);
    if (role === 'staff' || role === 'admin') socket.join('staff');
    socket.emit('ready', { userId: id, role, rooms: [...socket.rooms].filter((r) => r !== socket.id) });
  });

  return io;
}

// ----- emit helpers (call ONLY after COMMIT) -----

/** Everyone sees availability changes. */
function emitAvailabilityChanged(equipment) {
  if (!io) return;
  io.to('all').emit('availability:changed', {
    equipmentId: equipment.id,
    availableQty: equipment.available_qty,
    totalQty: equipment.total_qty,
    deleted: Boolean(equipment.deleted),
  });
}

/** Only the owning student and staff see a loan change. */
function emitLoanChanged(loan, action) {
  if (!io) return;
  io.to(`user:${loan.user_id}`).to('staff').emit('loan:changed', { action, loan });
}

module.exports = { initSocket, emitAvailabilityChanged, emitLoanChanged, getIO: () => io };
