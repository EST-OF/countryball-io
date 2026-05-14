const http = require('http');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const TICK_RATE = 1000 / 20; // 20ms = 50 ticks/sec for smoother server-side movement
const TICK_DT   = TICK_RATE / 1000; // delta-time in seconds
const MAP_W = 3000;
const MAP_H = 3000;
const FOOD_COUNT = 500;
const START_SCORE = 20;
const BOOST_DRAIN = 0.18;
const BOOST_REGEN = 0.04;
const BOOST_MIN_SCORE = 10;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

const players = new Map();
const foods = [];
let nextFoodId = 1;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function scoreToRadius(score) {
  return Math.sqrt(score) * 3.5 + 8;
}

function scoreToSpeed(score) {
  return 3.5 * Math.max(0.5, 1 - score * 0.003);
}

function sanitizeName(name) {
  return String(name || 'Player').trim().slice(0, 18) || 'Player';
}

function createFood() {
  return {
    id: nextFoodId++,
    x: rand(10, MAP_W - 10),
    y: rand(10, MAP_H - 10),
    r: Math.floor(rand(4, 8)),
    color: ['#ff006e', '#00f5ff', '#39ff14', '#ffff00', '#ff6b35', '#be4bdb', '#f72585'][Math.floor(Math.random() * 7)],
    score: 1 + Math.floor(rand(4, 8) / 4)
  };
}

function refillFood() {
  while (foods.length < FOOD_COUNT) foods.push(createFood());
}

function createPlayer(id, profile) {
  const radius = scoreToRadius(START_SCORE);
  return {
    id,
    name: sanitizeName(profile.name),
    flag: profile.code || 'in',
    color: profile.color || '#FF9933',
    x: rand(radius + 20, MAP_W - radius - 20),
    y: rand(radius + 20, MAP_H - radius - 20),
    score: START_SCORE,
    boostEnergy: 1,
    input: { dx: 0, dy: 0, boost: false }
  };
}

function getLeaderboard() {
  return [...players.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((player) => ({
      id: player.id,
      name: player.name,
      score: Math.floor(player.score),
      flag: player.flag
    }));
}

function broadcastFeed(html) {
  io.emit('feed', { html });
}

function getState() {
  // The server is authoritative: clients only render this snapshot.
  return {
    map: { width: MAP_W, height: MAP_H },
    foods,
    players: [...players.values()].map((player) => ({
      id: player.id,
      x: player.x,
      y: player.y,
      score: player.score,
      radius: scoreToRadius(player.score),
      name: player.name,
      flag: player.flag,
      color: player.color,
      boostEnergy: player.boostEnergy
    })),
    leaderboard: getLeaderboard()
  };
}

function updatePlayers() {
  for (const player of players.values()) {
    const input = player.input || { dx: 0, dy: 0, boost: false };
    const inputLength = Math.hypot(input.dx, input.dy) || 1;
    const dirX = clamp(input.dx / inputLength, -1, 1);
    const dirY = clamp(input.dy / inputLength, -1, 1);
    let speed = scoreToSpeed(player.score);

    // Movement and boost are validated here so clients cannot fake speed/size.
    const canBoost = input.boost && player.boostEnergy > 0 && player.score > BOOST_MIN_SCORE;
    if (canBoost) {
      speed *= 2.1;
      player.boostEnergy = Math.max(0, player.boostEnergy - BOOST_DRAIN * TICK_DT);
      if (player.boostEnergy < 0.01) player.score = Math.max(BOOST_MIN_SCORE, player.score - 0.2);
    } else {
      player.boostEnergy = Math.min(1, player.boostEnergy + BOOST_REGEN * TICK_DT);
    }

    player.x += dirX * speed;
    player.y += dirY * speed;

    const radius = scoreToRadius(player.score);
    player.x = clamp(player.x, radius, MAP_W - radius);
    player.y = clamp(player.y, radius, MAP_H - radius);
  }
}

function handleFoodCollisions() {
  // Collect eaten food IDs first, then splice once – avoids O(n) shifts per eat
  const eaten = [];
  for (const player of players.values()) {
    const radius = scoreToRadius(player.score);
    for (let i = 0; i < foods.length; i++) {
      const food = foods[i];
      if (dist2(player, food) < (radius + food.r) * (radius + food.r)) {
        player.score += food.score;
        eaten.push(i);
      }
    }
  }
  // Remove in reverse order so indices stay valid
  for (let i = eaten.length - 1; i >= 0; i--) foods.splice(eaten[i], 1);
  refillFood();
}

function handlePlayerCollisions() {
  const list = [...players.values()];
  const removed = new Set();

  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (removed.has(a.id)) continue;

    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (removed.has(b.id)) continue;

      const aRadius = scoreToRadius(a.score);
      const bRadius = scoreToRadius(b.score);
      const collideDistance = aRadius + bRadius;

      if (dist2(a, b) >= collideDistance * collideDistance) continue;

      let winner = null;
      let loser = null;

      if (aRadius > bRadius * 1.05) {
        winner = a;
        loser = b;
      } else if (bRadius > aRadius * 1.05) {
        winner = b;
        loser = a;
      }

      if (!winner || !loser) continue;

      winner.score += Math.floor(loser.score * 0.6);
      removed.add(loser.id);

      io.to(winner.id).emit('kill', {
        victimName: loser.name,
        victimScore: Math.floor(loser.score)
      });

      // The eliminated player is always below the surviving players.
      const rank = players.size;

      io.to(loser.id).emit('gameOver', {
        killerName: winner.name,
        finalScore: Math.floor(loser.score),
        rank: rank || players.size
      });

      broadcastFeed('<span class="feed-name">' + winner.name + '</span> <span class="feed-kill">eliminated</span> ' + loser.name);
    }
  }

  for (const id of removed) players.delete(id);
}

function gameTick() {
  updatePlayers();
  handleFoodCollisions();
  handlePlayerCollisions();
  io.emit('state', getState());
}

function serveFile(req, res) {
  // One small HTTP server serves both the frontend and Socket.io.
  const requestedPath = req.url === '/' ? '/index.html' : req.url;
  const safePath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(__dirname, safePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500);
      res.end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(serveFile);
const io = new Server(server, {
  cors: { origin: '*' }
});

refillFood();

io.on('connection', (socket) => {
  socket.on('joinGame', (profile = {}) => {
    players.set(socket.id, createPlayer(socket.id, profile));
    socket.emit('joined', { id: socket.id });
    broadcastFeed('<span class="feed-name">' + sanitizeName(profile.name) + '</span> joined the game');
  });

  socket.on('playerInput', (payload = {}) => {
    const player = players.get(socket.id);
    if (!player) return;

    const dx = Number(payload.dx) || 0;
    const dy = Number(payload.dy) || 0;

    player.input = {
      dx: clamp(dx, -1, 1),
      dy: clamp(dy, -1, 1),
      boost: Boolean(payload.boost)
    };
  });

  socket.on('leaveGame', () => {
    players.delete(socket.id);
  });

  socket.on('disconnect', () => {
    players.delete(socket.id);
  });
});

setInterval(gameTick, TICK_RATE);

server.listen(PORT, () => {
  console.log('CountryBall.io multiplayer server running on http://localhost:' + PORT);
});
