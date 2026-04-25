const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(express.static(path.join(__dirname, 'public')));

// ─── MAP ───────────────────────────────────────────────────────────────────
const MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1],
  [1,0,0,1,0,0,0,0,0,2,0,0,2,0,0,0,0,0,1,0,0,0,0,1],
  [1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,1,1,1,0,0,0,1,1,1,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1],
  [1,0,0,1,0,0,0,0,0,3,0,0,3,0,0,0,0,0,1,0,0,0,0,1],
  [1,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];
const MW = MAP[0].length, MH = MAP.length;

// ─── WEAPONS ───────────────────────────────────────────────────────────────
const WEAPONS = {
  knife:   { name:'KNIFE',    damage:50,  fireRate:600,  reload:0,    ammo:Infinity, reserve:Infinity, spread:0,    speed:1.0,  price:0,    auto:false },
  classic: { name:'CLASSIC',  damage:26,  fireRate:400,  reload:1500, ammo:12,       reserve:36,       spread:0.03, speed:0.88, price:0,    auto:false },
  ghost:   { name:'GHOST',    damage:30,  fireRate:400,  reload:1500, ammo:15,       reserve:45,       spread:0.02, speed:0.88, price:500,  auto:false },
  sheriff: { name:'SHERIFF',  damage:55,  fireRate:400,  reload:2000, ammo:6,        reserve:24,       spread:0.01, speed:0.85, price:800,  auto:false },
  spectre: { name:'SPECTRE',  damage:22,  fireRate:130,  reload:2200, ammo:30,       reserve:90,       spread:0.04, speed:0.85, price:1600, auto:true  },
  bulldog: { name:'BULLDOG',  damage:35,  fireRate:350,  reload:2400, ammo:24,       reserve:72,       spread:0.04, speed:0.82, price:2050, auto:false },
  phantom: { name:'PHANTOM',  damage:39,  fireRate:110,  reload:2500, ammo:30,       reserve:90,       spread:0.06, speed:0.80, price:2900, auto:true  },
  vandal:  { name:'VANDAL',   damage:40,  fireRate:110,  reload:2500, ammo:25,       reserve:75,       spread:0.05, speed:0.80, price:2900, auto:true  },
  operator:{ name:'OPERATOR', damage:150, fireRate:1500, reload:3000, ammo:5,        reserve:15,       spread:0.0,  speed:0.72, price:4700, auto:false },
  odin:    { name:'ODIN',     damage:38,  fireRate:100,  reload:3500, ammo:100,      reserve:300,      spread:0.08, speed:0.75, price:3200, auto:true  },
};

// ─── SITES ─────────────────────────────────────────────────────────────────
const SITE_A = { x:8, y:3, w:5, h:3 };
const SITE_B = { x:8, y:11, w:5, h:3 };

function inSite(x, y) {
  const px = Math.floor(x), py = Math.floor(y);
  if (px >= SITE_A.x && px < SITE_A.x + SITE_A.w && py >= SITE_A.y && py < SITE_A.y + SITE_A.h) return 'A';
  if (px >= SITE_B.x && px < SITE_B.x + SITE_B.w && py >= SITE_B.y && py < SITE_B.y + SITE_B.h) return 'B';
  return null;
}

// ─── COLLISION ─────────────────────────────────────────────────────────────
function isWall(x, y) {
  const mx = Math.floor(x), my = Math.floor(y);
  if (mx < 0 || my < 0 || mx >= MW || my >= MH) return true;
  return MAP[my][mx] === 1;
}

function castRay(ox, oy, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  let dist = 0;
  for (let i = 0; i < 80; i++) {
    dist += 0.05;
    const x = ox + cos * dist, y = oy + sin * dist;
    if (isWall(x, y)) return { dist, hit: true };
  }
  return { dist: 80, hit: false };
}

function hasLOS(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return true;
  const angle = Math.atan2(dy, dx);
  const ray = castRay(ax, ay, angle);
  return ray.dist >= dist - 0.5;
}

// ─── ROOMS ─────────────────────────────────────────────────────────────────
const rooms = {};

function createRoom(roomId) {
  return {
    id: roomId,
    players: {},
    smokes: [],
    spike: null,
    spikeTimer: 0,
    spikeExploding: false,
    roundNum: 1,
    scoreAtk: 0,
    scoreDef: 0,
    roundPhase: 'buy',  // buy | live | end
    roundTimer: 0,
    roundEndTimer: 0,
    buyTimer: 15,
    lastTick: Date.now(),
  };
}

// Spawn points: attackers left side, defenders right side
const ATK_SPAWNS = [
  { x: 2, y: 2 }, { x: 2, y: 8 }, { x: 2, y: 14 },
  { x: 3, y: 5 }, { x: 3, y: 11 },
];
const DEF_SPAWNS = [
  { x: 21, y: 2 }, { x: 21, y: 8 }, { x: 21, y: 14 },
  { x: 20, y: 5 }, { x: 20, y: 11 },
];

function initPlayerState(role, spawnIdx) {
  const spawn = role === 'attack'
    ? ATK_SPAWNS[spawnIdx % ATK_SPAWNS.length]
    : DEF_SPAWNS[spawnIdx % DEF_SPAWNS.length];
  return {
    x: spawn.x, y: spawn.y,
    angle: role === 'attack' ? 0 : Math.PI,
    hp: 100, armor: 50,
    alive: true,
    weapon: 'classic',
    ammo: { ...Object.fromEntries(Object.entries(WEAPONS).map(([k,v]) => [k, v.ammo === Infinity ? 999 : v.ammo])) },
    reserve: { ...Object.fromEntries(Object.entries(WEAPONS).map(([k,v]) => [k, v.reserve === Infinity ? 999 : v.reserve])) },
    money: 800,
    kills: 0, deaths: 0,
    lastFire: 0,
    reloading: false,
    reloadEnd: 0,
    skillQ: true, skillE: true,
    skillXCharge: 0,
    planting: false,
    plantProgress: 0,
  };
}

function assignRoles(room) {
  const ids = Object.keys(room.players);
  ids.forEach((id, i) => {
    room.players[id].role = i % 2 === 0 ? 'attack' : 'defense';
  });
}

function respawnAll(room) {
  let atkIdx = 0, defIdx = 0;
  Object.values(room.players).forEach(p => {
    const idx = p.role === 'attack' ? atkIdx++ : defIdx++;
    const spawn = p.role === 'attack'
      ? ATK_SPAWNS[idx % ATK_SPAWNS.length]
      : DEF_SPAWNS[idx % DEF_SPAWNS.length];
    p.x = spawn.x; p.y = spawn.y;
    p.angle = p.role === 'attack' ? 0 : Math.PI;
    p.hp = 100; p.armor = 50; p.alive = true;
    p.planting = false; p.plantProgress = 0;
    p.reloading = false;
  });
}

function startBuyPhase(room) {
  room.roundPhase = 'buy';
  room.buyTimer = 15;
  room.spike = null;
  room.spikeTimer = 0;
  room.spikeExploding = false;
  room.smokes = [];
  respawnAll(room);
  // Swap roles every round (odd rounds: player 0 atk, even: player 0 def)
  if (room.roundNum % 12 === 0) {
    Object.values(room.players).forEach(p => {
      p.role = p.role === 'attack' ? 'defense' : 'attack';
    });
  }
  broadcastState(room);
  io.to(room.id).emit('phase', { phase: 'buy', timer: room.buyTimer });
}

function startLivePhase(room) {
  room.roundPhase = 'live';
  room.roundTimer = 100;
  broadcastState(room);
  io.to(room.id).emit('phase', { phase: 'live', timer: room.roundTimer });
}

function endRound(room, winner) {
  if (room.roundPhase === 'end') return;
  room.roundPhase = 'end';

  const reward = winner === 'attack' ? 3000 : 1900;
  const loserReward = 1900;

  Object.values(room.players).forEach(p => {
    if (p.role === winner || (winner === 'attack' && p.role === 'attack') || (winner === 'defense' && p.role === 'defense')) {
      p.money = Math.min(9000, p.money + reward);
    } else {
      p.money = Math.min(9000, p.money + loserReward);
    }
  });

  if (winner === 'attack') room.scoreAtk++;
  else room.scoreDef++;

  io.to(room.id).emit('roundEnd', {
    winner,
    scoreAtk: room.scoreAtk,
    scoreDef: room.scoreDef,
    roundNum: room.roundNum,
  });

  room.roundNum++;
  setTimeout(() => {
    startBuyPhase(room);
  }, 5000);
}

function broadcastState(room) {
  const state = {
    players: Object.fromEntries(
      Object.entries(room.players).map(([id, p]) => [id, {
        x: p.x, y: p.y, angle: p.angle,
        hp: p.hp, armor: p.armor, alive: p.alive,
        weapon: p.weapon, role: p.role,
        kills: p.kills, deaths: p.deaths,
        money: p.money,
        ammo: p.ammo[p.weapon],
        reserve: p.reserve[p.weapon],
        planting: p.planting,
        plantProgress: p.plantProgress,
        skillQ: p.skillQ, skillE: p.skillE,
        skillXCharge: p.skillXCharge,
        name: p.name,
      }])
    ),
    spike: room.spike,
    spikeTimer: room.spikeTimer,
    spikeExploding: room.spikeExploding,
    smokes: room.smokes,
    scoreAtk: room.scoreAtk,
    scoreDef: room.scoreDef,
    roundNum: room.roundNum,
    roundPhase: room.roundPhase,
    roundTimer: Math.ceil(room.roundTimer),
  };
  io.to(room.id).emit('state', state);
}

// ─── GAME TICK ─────────────────────────────────────────────────────────────
setInterval(() => {
  const now = Date.now();
  Object.values(rooms).forEach(room => {
    const dt = (now - room.lastTick) / 1000;
    room.lastTick = now;

    if (room.roundPhase === 'buy') {
      room.buyTimer -= dt;
      if (room.buyTimer <= 0) startLivePhase(room);
      else io.to(room.id).emit('timerTick', { phase: 'buy', timer: Math.ceil(room.buyTimer) });
    }

    if (room.roundPhase === 'live') {
      room.roundTimer -= dt;

      // Spike countdown
      if (room.spike && !room.spikeExploding) {
        room.spikeTimer -= dt * 1000;
        if (room.spikeTimer <= 0) {
          room.spikeExploding = true;
          io.to(room.id).emit('spikeExplode');
          setTimeout(() => endRound(room, 'attack'), 2000);
        }
      }

      // Planting progress
      Object.values(room.players).forEach(p => {
        if (p.planting && p.alive && !room.spike) {
          p.plantProgress += dt / 4;
          if (p.plantProgress >= 1) {
            p.planting = false;
            p.plantProgress = 0;
            room.spike = { x: p.x, y: p.y };
            room.spikeTimer = 45000;
            p.money = Math.min(9000, p.money + 300);
            io.to(room.id).emit('spikePlanted', { x: p.x, y: p.y, planterId: p.id, planter: p.name });
          }
        }
      });

      // Timer up
      if (room.roundTimer <= 0) {
        endRound(room, room.spike ? 'attack' : 'defense');
        return;
      }

      // Check team wipes
      const players = Object.values(room.players);
      const atkAlive = players.filter(p => p.role === 'attack' && p.alive).length;
      const defAlive = players.filter(p => p.role === 'defense' && p.alive).length;
      if (atkAlive === 0 && players.filter(p => p.role === 'attack').length > 0) {
        endRound(room, 'defense');
        return;
      }
      if (defAlive === 0 && players.filter(p => p.role === 'defense').length > 0) {
        endRound(room, 'attack');
        return;
      }

      // Reload completion
      const nowMs = Date.now();
      players.forEach(p => {
        if (p.reloading && nowMs >= p.reloadEnd) {
          const w = WEAPONS[p.weapon];
          const need = w.ammo - p.ammo[p.weapon];
          const take = Math.min(need, p.reserve[p.weapon]);
          p.ammo[p.weapon] += take;
          p.reserve[p.weapon] -= take;
          p.reloading = false;
        }
      });

      io.to(room.id).emit('timerTick', { phase: 'live', timer: Math.ceil(room.roundTimer) });
      broadcastState(room);
    }
  });
}, 50); // 20 ticks/sec

// ─── SOCKET EVENTS ─────────────────────────────────────────────────────────
io.on('connection', socket => {
  console.log('Connected:', socket.id);

  socket.on('joinRoom', ({ roomId, playerName }) => {
    let room = rooms[roomId];
    if (!room) {
      room = createRoom(roomId);
      rooms[roomId] = room;
    }

    const playerCount = Object.keys(room.players).length;
    const role = playerCount % 2 === 0 ? 'attack' : 'defense';
    const spawnIdx = Object.values(room.players).filter(p => p.role === role).length;
    const state = initPlayerState(role, spawnIdx);
    state.id = socket.id;
    state.name = playerName || ('Player' + (playerCount + 1));

    room.players[socket.id] = state;
    socket.join(roomId);
    socket.roomId = roomId;

    socket.emit('joined', {
      id: socket.id,
      role,
      map: MAP,
      weapons: WEAPONS,
    });

    io.to(roomId).emit('playerJoined', { id: socket.id, name: state.name, role });
    broadcastState(room);
    socket.emit('phase', { phase: room.roundPhase, timer: room.roundPhase === 'buy' ? Math.ceil(room.buyTimer) : Math.ceil(room.roundTimer) });
  });

  // Movement from client
  socket.on('move', ({ x, y, angle }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (!p || !p.alive || room.roundPhase !== 'live') return;
    // Server-side wall check
    if (!isWall(x, p.y)) p.x = x;
    if (!isWall(p.x, y)) p.y = y;
    p.angle = angle;
  });

  // Shoot
  socket.on('shoot', ({ angle }) => {
    const room = rooms[socket.roomId];
    if (!room || room.roundPhase !== 'live') return;
    const shooter = room.players[socket.id];
    if (!shooter || !shooter.alive) return;
    const w = WEAPONS[shooter.weapon];
    if (w.ammo === Infinity) {
      // Knife melee check
      Object.entries(room.players).forEach(([id, target]) => {
        if (id === socket.id || !target.alive) return;
        const dx = target.x - shooter.x, dy = target.y - shooter.y;
        if (Math.sqrt(dx * dx + dy * dy) < 1.5) {
          dealDamage(room, socket.id, id, w.damage, 'KNIFE');
        }
      });
      return;
    }
    const now = Date.now();
    if (now - shooter.lastFire < w.fireRate) return;
    if (shooter.reloading) return;
    if (shooter.ammo[shooter.weapon] <= 0) { triggerReload(room, socket.id); return; }

    shooter.lastFire = now;
    shooter.ammo[shooter.weapon]--;

    // Raycast bullet
    const spread = (Math.random() - 0.5) * w.spread * 2;
    const bulletAngle = angle + spread;
    const ray = castRay(shooter.x, shooter.y, bulletAngle);

    // Check hit on other players
    Object.entries(room.players).forEach(([id, target]) => {
      if (id === socket.id || !target.alive) return;
      // Must be enemy
      if (target.role === shooter.role) return;
      const dx = target.x - shooter.x, dy = target.y - shooter.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const targetAngle = Math.atan2(dy, dx);
      let angleDiff = Math.abs(targetAngle - bulletAngle);
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      angleDiff = Math.abs(angleDiff);
      const threshold = Math.max(0.08, 0.25 / Math.max(1, dist));
      if (angleDiff < threshold && ray.dist >= dist - 0.4) {
        // Check smokes
        const inSmoke = room.smokes.some(s => {
          const sdx = s.x - (shooter.x + target.x) / 2;
          const sdy = s.y - (shooter.y + target.y) / 2;
          return sdx * sdx + sdy * sdy < 2;
        });
        if (!inSmoke) dealDamage(room, socket.id, id, w.damage, shooter.weapon.toUpperCase());
      }
    });

    broadcastState(room);
  });

  function dealDamage(room, shooterId, targetId, dmg, weaponName) {
    const target = room.players[targetId];
    const shooter = room.players[shooterId];
    if (!target || !target.alive) return;

    let actualDmg = dmg;
    if (target.armor > 0) {
      const absorb = Math.min(target.armor, dmg * 0.5);
      target.armor = Math.max(0, target.armor - absorb);
      actualDmg = dmg - absorb;
    }
    target.hp = Math.max(0, target.hp - actualDmg);

    // Hit confirmation to shooter
    io.to(shooterId).emit('hitConfirm', { targetId, damage: Math.round(actualDmg) });
    // Damage to target
    io.to(targetId).emit('damaged', { damage: Math.round(actualDmg), fromId: shooterId });

    if (target.hp <= 0) {
      target.alive = false;
      target.deaths++;
      if (shooter) {
        shooter.kills++;
        shooter.money = Math.min(9000, shooter.money + 200);
        shooter.skillXCharge = Math.min(7, shooter.skillXCharge + 1);
      }
      io.to(room.id).emit('playerKilled', {
        killerId: shooterId,
        killerName: shooter ? shooter.name : '?',
        targetId,
        targetName: target.name,
        weapon: weaponName,
      });
    }
  }

  // Reload
  socket.on('reload', () => {
    const room = rooms[socket.roomId];
    if (!room) return;
    triggerReload(room, socket.id);
  });

  function triggerReload(room, id) {
    const p = room.players[id];
    if (!p || p.reloading) return;
    const w = WEAPONS[p.weapon];
    if (w.reserve === Infinity || w.ammo === Infinity) return;
    const need = w.ammo - p.ammo[p.weapon];
    if (need <= 0 || p.reserve[p.weapon] <= 0) return;
    p.reloading = true;
    p.reloadEnd = Date.now() + w.reload;
    io.to(id).emit('reloading', { duration: w.reload });
  }

  // Buy weapon
  socket.on('buyWeapon', ({ weapon }) => {
    const room = rooms[socket.roomId];
    if (!room || room.roundPhase !== 'buy') return;
    const p = room.players[socket.id];
    const w = WEAPONS[weapon];
    if (!p || !w) return;
    if (p.money < w.price) { socket.emit('buyFail', 'crédits insuffisants'); return; }
    p.money -= w.price;
    p.weapon = weapon;
    p.ammo[weapon] = w.ammo === Infinity ? 999 : w.ammo;
    p.reserve[weapon] = w.reserve === Infinity ? 999 : w.reserve;
    socket.emit('buySuccess', { weapon, money: p.money });
  });

  // Switch weapon
  socket.on('switchWeapon', ({ weapon }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (p) p.weapon = weapon;
  });

  // Spike plant
  socket.on('startPlant', () => {
    const room = rooms[socket.roomId];
    if (!room || room.roundPhase !== 'live') return;
    const p = room.players[socket.id];
    if (!p || !p.alive || p.role !== 'attack' || room.spike) return;
    const site = inSite(p.x, p.y);
    if (!site) { socket.emit('plantFail', '사이트 안에서만 설치 가능!'); return; }
    p.planting = true;
    p.plantProgress = 0;
    io.to(room.id).emit('playerPlanting', { id: socket.id, name: p.name, site });
  });

  socket.on('stopPlant', () => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (p) { p.planting = false; p.plantProgress = 0; }
  });

  // Spike defuse
  socket.on('startDefuse', () => {
    const room = rooms[socket.roomId];
    if (!room || !room.spike || room.spikeExploding) return;
    const p = room.players[socket.id];
    if (!p || !p.alive || p.role !== 'defense') return;
    const dx = p.x - room.spike.x, dy = p.y - room.spike.y;
    if (Math.sqrt(dx * dx + dy * dy) > 1.5) { socket.emit('defuseFail', '스파이크에 더 가까이!'); return; }
    p.defusing = true;
    p.defuseProgress = 0;
    socket.emit('defusing');
  });

  socket.on('defuseTick', ({ progress }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (!p || !p.defusing) return;
    p.defuseProgress = progress;
    if (progress >= 1) {
      p.defusing = false;
      room.spike = null;
      room.spikeTimer = 0;
      p.money = Math.min(9000, p.money + 300);
      io.to(room.id).emit('spikeDefused', { defuserId: socket.id, defuserName: p.name });
      endRound(room, 'defense');
    }
  });

  // Skills
  socket.on('useSkillQ', () => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (!p || !p.skillQ) return;
    p.skillQ = false;
    io.to(room.id).emit('flashBang', { x: p.x, y: p.y, sourceId: socket.id });
    setTimeout(() => { p.skillQ = true; }, 20000);
  });

  socket.on('useSkillE', () => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (!p || !p.skillE) return;
    p.skillE = false;
    const sx = p.x + Math.cos(p.angle) * 3;
    const sy = p.y + Math.sin(p.angle) * 3;
    const smoke = { x: sx, y: sy, id: Date.now() };
    room.smokes.push(smoke);
    io.to(room.id).emit('smokeSpawned', smoke);
    setTimeout(() => {
      room.smokes = room.smokes.filter(s => s.id !== smoke.id);
      io.to(room.id).emit('smokeRemoved', { id: smoke.id });
      p.skillE = true;
    }, 15000);
  });

  socket.on('useSkillX', () => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (!p || p.skillXCharge < 7) return;
    p.skillXCharge = 0;
    // Ult: Reveal all enemies for 5s
    io.to(room.id).emit('ultActivated', { sourceId: socket.id, sourceName: p.name });
  });

  socket.on('disconnect', () => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const p = room.players[socket.id];
    if (p) {
      io.to(socket.roomId).emit('playerLeft', { id: socket.id, name: p.name });
      delete room.players[socket.id];
    }
    if (Object.keys(room.players).length === 0) {
      delete rooms[socket.roomId];
      console.log('Room deleted:', socket.roomId);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`VALOCRAFT server running on port ${PORT}`));
