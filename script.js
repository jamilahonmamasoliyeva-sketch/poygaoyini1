// --- 1. AUDIO (DVIGATEL VA EFFEKTLAR) ---
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let engineOsc = null;
let engineGain = null;

function initAudio() {
    try {
        if (!audioCtx) {
            audioCtx = new AudioCtx();
            engineOsc = audioCtx.createOscillator();
            engineGain = audioCtx.createGain();
            engineOsc.type = 'sawtooth';
            engineOsc.frequency.value = 55;
            engineGain.gain.value = 0.03;
            engineOsc.connect(engineGain);
            engineGain.connect(audioCtx.destination);
            engineOsc.start();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {}
}

function updateEngineSound(speedRatio, active) {
    if (!engineOsc || !engineGain || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (!active) {
        engineGain.gain.setTargetAtTime(0.0, now, 0.05);
        return;
    }
    const targetFreq = 48 + Math.abs(speedRatio) * 115;
    engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    engineGain.gain.setTargetAtTime(0.03 + Math.abs(speedRatio) * 0.04, now, 0.06);
}

function playCollectSound() {
    try {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        const now = audioCtx.currentTime;
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
    } catch (e) {}
}

// --- 2. THREE.JS SAHNA VA YORUG'LIK ---
const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6ec6ff);
scene.fog = new THREE.Fog(0x6ec6ff, 90, 260);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 320);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b4d3b, 0.85);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff6e5, 0.9);
dirLight.position.set(80, 140, 60);
dirLight.castShadow = true;
scene.add(dirLight);

// --- 3. SHAHAR XARITASI VA BINOLAR ---
const CITY_LIMIT = 195;
const GRID_STEP = 44;
const ROAD_WIDTH = 12;

// Asosiy yer (yashil maysazor)
const grassGeo = new THREE.PlaneGeometry(520, 520);
const grassMat = new THREE.MeshLambertMaterial({ color: 0x3b7a3e });
const grassMesh = new THREE.Mesh(grassGeo, grassMat);
grassMesh.rotation.x = -Math.PI / 2;
grassMesh.position.y = -0.04;
scene.add(grassMesh);

// Asfalt yo'llar to'ri
const roadMat = new THREE.MeshLambertMaterial({ color: 0x2b303a });
const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

for (let coord = -176; coord <= 176; coord += GRID_STEP) {
    // Shimol-Janub yo'llari
    const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 380), roadMat);
    roadZ.rotation.x = -Math.PI / 2;
    roadZ.position.set(coord, 0.01, 0);
    scene.add(roadZ);

    // G'arb-Sharq yo'llari
    const roadX = new THREE.Mesh(new THREE.PlaneGeometry(380, ROAD_WIDTH), roadMat);
    roadX.rotation.x = -Math.PI / 2;
    roadX.position.set(0, 0.015, coord);
    scene.add(roadX);

    // Sariq markaziy chiziqlar
    for (let d = -170; d <= 170; d += 12) {
        const dashZ = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 5), lineMat);
        dashZ.rotation.x = -Math.PI / 2;
        dashZ.position.set(coord, 0.025, d);
        scene.add(dashZ);

        const dashX = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.35), lineMat);
        dashX.rotation.x = -Math.PI / 2;
        dashX.position.set(d, 0.025, coord);
        scene.add(dashX);
    }
}

// Shahar chegarasi devori
const wallMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
[
    [0, 2, -CITY_LIMIT - 4, 410, 4, 4],
    [0, 2, CITY_LIMIT + 4, 410, 4, 4],
    [-CITY_LIMIT - 4, 2, 0, 4, 4, 410],
    [CITY_LIMIT + 4, 2, 0, 4, 4, 410]
].forEach(([x, y, z, w, h, d]) => {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    wMesh.position.set(x, y, z);
    scene.add(wMesh);
});

// Binolar va Bog'lar (To'qnashuv qutilari bilan)
const buildingColliders = [];
const buildingPalette = [0x64748b, 0x94a3b8, 0xd97706, 0x3b82f6, 0xe11d48, 0x0d9488, 0x8b5cf6];

function createTree(x, z) {
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.45, 2.5, 8),
        new THREE.MeshLambertMaterial({ color: 0x5c4033 })
    );
    trunk.position.set(x, 1.25, z);
    scene.add(trunk);

    const crown = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 5.2, 8),
        new THREE.MeshLambertMaterial({ color: 0x15803d })
    );
    crown.position.set(x, 4.8, z);
    scene.add(crown);
}

for (let bx = -154; bx <= 154; bx += GRID_STEP) {
    for (let bz = -154; bz <= 154; bz += GRID_STEP) {
        // Markaziy chorrahani ochiq qoldiramiz
        if (Math.abs(bx) < 25 && Math.abs(bz) < 25) {
            createTree(bx - 10, bz - 10);
            createTree(bx + 10, bz + 10);
            continue;
        }

        const blockSize = 24;
        const height = 14 + Math.abs(Math.sin(bx * 0.13 + bz * 0.17)) * 34;
        const color = buildingPalette[Math.abs(Math.floor(bx + bz)) % buildingPalette.length];

        const bMesh = new THREE.Mesh(
            new THREE.BoxGeometry(blockSize, height, blockSize),
            new THREE.MeshLambertMaterial({ color })
        );
        bMesh.position.set(bx, height / 2, bz);
        scene.add(bMesh);

        // Tom qismi bezagi
        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(blockSize - 2, 1.2, blockSize - 2),
            new THREE.MeshLambertMaterial({ color: 0x1e293b })
        );
        roof.position.set(bx, height + 0.6, bz);
        scene.add(roof);

        buildingColliders.push({
            x: bx,
            z: bz,
            halfW: blockSize / 2,
            halfD: blockSize / 2
        });
    }
}

// Tramplinlar (Sakrovchi rampalar)
const ramps = [];
function createRamp(x, z, rotY) {
    const group = new THREE.Group();
    const rampGeo = new THREE.BoxGeometry(7, 0.5, 11);
    const rampMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b });
    const mesh = new THREE.Mesh(rampGeo, rampMat);
    mesh.rotation.x = -0.26;
    mesh.position.y = 1.3;
    group.add(mesh);

    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    scene.add(group);
    ramps.push({ x, z, radius: 5.5 });
}

createRamp(0, -44, 0);
createRamp(88, 0, Math.PI / 2);
createRamp(-88, 44, -Math.PI / 2);
createRamp(44, 88, Math.PI);

// --- 4. AVTOMOBIL MODELI ---
const carGroup = new THREE.Group();
scene.add(carGroup);

// Kuzov
const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.75, 4.5),
    new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.45, roughness: 0.25 })
);
chassis.position.y = 0.75;
carGroup.add(chassis);

// Salon / Tom
const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.65, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.2, roughness: 0.3 })
);
cabin.position.set(0, 1.4, -0.2);
carGroup.add(cabin);

// Old faralar va orqa chiroqlar
const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

[-0.75, 0.75].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), headLightMat);
    hl.position.set(lx, 0.78, -2.26);
    carGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.1), tailLightMat);
    tl.position.set(lx, 0.82, 2.26);
    carGroup.add(tl);
});

// G'ildiraklar
const wheels = [];
const wheelGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.34, 16);
wheelGeo.rotateZ(Math.PI / 2);
const wheelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

[
    [-1.15, 0.44, -1.4],
    [1.15, 0.44, -1.4],
    [-1.15, 0.44, 1.4],
    [1.15, 0.44, 1.4]
].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    carGroup.add(w);
    wheels.push(w);
});

// --- 5. YULDUZLAR VA POYGA CHEKPOYNTLARI ---
let stars = [];
const starGeo = new THREE.OctahedronGeometry(1.1, 0);
const starMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.4
});

function spawnStars() {
    stars.forEach(s => scene.remove(s));
    stars = [];
    for (let i = 0; i < 24; i++) {
        const roadCoord = (Math.floor(Math.random() * 9) - 4) * GRID_STEP;
        const alongCoord = (Math.random() - 0.5) * 320;
        const horizontal = Math.random() < 0.5;
        const sx = horizontal ? alongCoord : roadCoord;
        const sz = horizontal ? roadCoord : alongCoord;

        const mesh = new THREE.Mesh(starGeo, starMat);
        mesh.position.set(sx, 1.4, sz);
        scene.add(mesh);
        stars.push(mesh);
    }
}

const checkpointMesh = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.35, 12, 28),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
);
checkpointMesh.visible = false;
scene.add(checkpointMesh);

function placeNextCheckpoint() {
    const rx = (Math.floor(Math.random() * 7) - 3) * GRID_STEP;
    const rz = (Math.floor(Math.random() * 7) - 3) * GRID_STEP;
    checkpointMesh.position.set(rx, 3.8, rz);
    checkpointMesh.visible = true;
}

// --- 6. O'YIN HOLATI VA FIZIKA ---
let gameMode = 'freeroam'; // 'freeroam' | 'race'
let gameRunning = false;
let cameraMode = 0; // 0: tashqi, 1: kapot
let starsCollected = 0;
let checkpointsPassed = 0;
let bestRaceScore = parseInt(localStorage.getItem('city_car_best_cp') || '0', 10);
let raceTimer = 45.0;

const car = {
    x: 0,
    y: 0,
    z: 12,
    vy: 0,
    heading: 0,
    speed: 0,
    maxSpeed: 54,
    reverseMax: -20
};

const input = { up: false, down: false, left: false, right: false, brake: false };

// UI elementlari
const startScreen = document.getElementById('start-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const hud = document.getElementById('hud');
const modeDisplay = document.getElementById('mode-display');
const scoreLabel = document.getElementById('score-label');
const scoreVal = document.getElementById('score-val');
const timerPill = document.getElementById('timer-pill');
const timerVal = document.getElementById('timer-val');
const speedVal = document.getElementById('speed-val');
const gearVal = document.getElementById('gear-val');

// Rejim tanlash tugmalari
const btnFreeroam = document.getElementById('select-freeroam');
const btnRace = document.getElementById('select-race');

btnFreeroam.addEventListener('click', () => {
    gameMode = 'freeroam';
    btnFreeroam.classList.add('active');
    btnRace.classList.remove('active');
});

btnRace.addEventListener('click', () => {
    gameMode = 'race';
    btnRace.classList.add('active');
    btnFreeroam.classList.remove('active');
});

function resetCarPosition() {
    car.x = 0;
    car.y = 0;
    car.z = 12;
    car.vy = 0;
    car.heading = 0;
    car.speed = 0;
}

function startGame() {
    initAudio();
    resetCarPosition();

    starsCollected = 0;
    checkpointsPassed = 0;
    raceTimer = 45.0;

    if (gameMode === 'freeroam') {
        modeDisplay.textContent = 'Erkin Sayr';
        scoreLabel.textContent = 'YULDUZLAR:';
        scoreVal.textContent = '0';
        timerPill.classList.add('hidden');
        checkpointMesh.visible = false;
        spawnStars();
    } else {
        modeDisplay.textContent = 'Poyga / Vaqt sinovi';
        scoreLabel.textContent = 'CHEKPOYNTLAR:';
        scoreVal.textContent = '0';
        timerPill.classList.remove('hidden');
        stars.forEach(s => scene.remove(s));
        stars = [];
        placeNextCheckpoint();
    }

    startScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    gameRunning = true;
}

function finishRace() {
    gameRunning = false;
    updateEngineSound(0, false);
    if (checkpointsPassed > bestRaceScore) {
        bestRaceScore = checkpointsPassed;
        localStorage.setItem('city_car_best_cp', bestRaceScore.toString());
    }
    document.getElementById('final-cp').textContent = checkpointsPassed;
    document.getElementById('best-cp').textContent = bestRaceScore;
    hud.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
}

document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);
document.getElementById('reset-btn').addEventListener('click', resetCarPosition);
document.getElementById('camera-btn').addEventListener('click', () => {
    cameraMode = (cameraMode + 1) % 2;
});
document.getElementById('menu-btn').addEventListener('click', () => {
    gameRunning = false;
    updateEngineSound(0, false);
    hud.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
});

// Klaviatura boshqaruvi
window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') input.up = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') input.down = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
    if (e.code === 'Space') input.brake = true;
    if (e.code === 'KeyC') cameraMode = (cameraMode + 1) % 2;
    if (e.code === 'KeyR' && gameRunning) resetCarPosition();
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') input.up = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') input.down = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
    if (e.code === 'Space') input.brake = false;
});

// Mobil sensor tugmalari
function bindHoldBtn(id, prop) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('touchstart', (e) => { e.preventDefault(); input[prop] = true; });
    el.addEventListener('touchend', (e) => { e.preventDefault(); input[prop] = false; });
}
bindHoldBtn('btn-gas', 'up');
bindHoldBtn('btn-brake', 'down');
bindHoldBtn('btn-left', 'left');
bindHoldBtn('btn-right', 'right');

// --- 7. MINI-XARITA (RADAR) CHIZISH ---
const minimapCanvas = document.getElementById('minimap');
const mCtx = minimapCanvas.getContext('2d');

function drawMinimap() {
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const scale = 0.36;

    mCtx.clearRect(0, 0, w, h);
    mCtx.save();
    mCtx.translate(w / 2, h / 2);

    // Binolar
    mCtx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    for (const b of buildingColliders) {
        const rx = (b.x - car.x) * scale;
        const rz = (b.z - car.z) * scale;
        if (Math.abs(rx) > 85 || Math.abs(rz) > 85) continue;
        mCtx.fillRect(rx - b.halfW * scale, rz - b.halfD * scale, b.halfW * 2 * scale, b.halfD * 2 * scale);
    }

    // Yulduzlar yoki Chekpoynt
    if (gameMode === 'freeroam') {
        mCtx.fillStyle = '#facc15';
        for (const s of stars) {
            const sx = (s.position.x - car.x) * scale;
            const sz = (s.position.z - car.z) * scale;
            if (Math.hypot(sx, sz) < 70) {
                mCtx.beginPath();
                mCtx.arc(sx, sz, 3, 0, Math.PI * 2);
                mCtx.fill();
            }
        }
    } else if (checkpointMesh.visible) {
        const cx = (checkpointMesh.position.x - car.x) * scale;
        const cz = (checkpointMesh.position.z - car.z) * scale;
        const angle = Math.atan2(cz, cx);
        const dist = Math.min(64, Math.hypot(cx, cz));
        mCtx.fillStyle = '#22c55e';
        mCtx.beginPath();
        mCtx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 5, 0, Math.PI * 2);
        mCtx.fill();
    }

    // O'yinchi mashinasi (markazda yo'nalish bilan)
    mCtx.rotate(-car.heading);
    mCtx.fillStyle = '#38bdf8';
    mCtx.beginPath();
    mCtx.moveTo(0, -7);
    mCtx.lineTo(5, 6);
    mCtx.lineTo(-5, 6);
    mCtx.closePath();
    mCtx.fill();

    mCtx.restore();
}

// --- 8. TO'QNASHUV VA ASOSIY SIKL ---
function resolveCollisions() {
    const carRadius = 1.65;

    // Shahar chegarasi
    if (car.x < -CITY_LIMIT) { car.x = -CITY_LIMIT; car.speed *= 0.5; }
    if (car.x > CITY_LIMIT) { car.x = CITY_LIMIT; car.speed *= 0.5; }
    if (car.z < -CITY_LIMIT) { car.z = -CITY_LIMIT; car.speed *= 0.5; }
    if (car.z > CITY_LIMIT) { car.z = CITY_LIMIT; car.speed *= 0.5; }

    // Binolar bilan to'qnashuv
    for (const b of buildingColliders) {
        const closestX = Math.max(b.x - b.halfW, Math.min(car.x, b.x + b.halfW));
        const closestZ = Math.max(b.z - b.halfD, Math.min(car.z, b.z + b.halfD));
        const dx = car.x - closestX;
        const dz = car.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < carRadius * carRadius) {
            const dist = Math.sqrt(distSq) || 0.01;
            const overlap = carRadius - dist;
            car.x += (dx / dist) * overlap;
            car.z += (dz / dist) * overlap;
            car.speed *= 0.65;
        }
    }
}

let prevTime = performance.now();

function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;

    if (gameRunning) {
        // Gaz va tormoz
        if (input.up) {
            car.speed += 32 * dt;
        } else if (input.down) {
            car.speed -= 34 * dt;
        } else {
            car.speed *= Math.pow(0.28, dt); // Tabiiy sekinlashuv
        }

        if (input.brake) {
            car.speed *= Math.pow(0.05, dt);
        }

        car.speed = Math.max(car.reverseMax, Math.min(car.maxSpeed, car.speed));

        // Rul boshqaruvi
        if (Math.abs(car.speed) > 0.6) {
            const turnFactor = input.brake ? 2.8 : 2.15;
            const dir = car.speed >= 0 ? 1 : -1;
            if (input.left) car.heading += turnFactor * dt * dir;
            if (input.right) car.heading -= turnFactor * dt * dir;
        }

        // Oldinga harakat
        const forwardX = -Math.sin(car.heading);
        const forwardZ = -Math.cos(car.heading);
        car.x += forwardX * car.speed * dt;
        car.z += forwardZ * car.speed * dt;

        // Tramplindan sakrash
        for (const r of ramps) {
            if (Math.hypot(car.x - r.x, car.z - r.z) < r.radius && car.y <= 0.1 && Math.abs(car.speed) > 18) {
                car.vy = 11.5;
            }
        }

        if (car.y > 0 || car.vy > 0) {
            car.y += car.vy * dt;
            car.vy -= 26 * dt;
            if (car.y <= 0) {
                car.y = 0;
                car.vy = 0;
            }
        }

        resolveCollisions();

        // Mashina transformatsiyasi va g'ildiraklar aylanishi
        carGroup.position.set(car.x, car.y, car.z);
        carGroup.rotation.y = car.heading;
        wheels.forEach(w => { w.rotation.x -= car.speed * dt * 1.8; });

        // HUD va ovoz yangilanishi
        const kmh = Math.round(Math.abs(car.speed) * 2.6);
        speedVal.textContent = kmh;
        if (Math.abs(car.speed) < 0.5) gearVal.textContent = 'N';
        else if (car.speed < 0) gearVal.textContent = 'R';
        else gearVal.textContent = 'D' + Math.min(5, Math.floor(kmh / 28) + 1);

        updateEngineSound(car.speed / car.maxSpeed, true);

        // Rejim bo'yicha maqsadlar
        if (gameMode === 'freeroam') {
            for (let i = stars.length - 1; i >= 0; i--) {
                const s = stars[i];
                s.rotation.y += dt * 2.5;
                if (Math.hypot(car.x - s.position.x, car.z - s.position.z) < 3.2) {
                    scene.remove(s);
                    stars.splice(i, 1);
                    starsCollected++;
                    scoreVal.textContent = starsCollected;
                    playCollectSound();
                }
            }
            if (stars.length < 8) spawnStars();
        } else {
            raceTimer -= dt;
            timerVal.textContent = Math.max(0, raceTimer).toFixed(1) + 's';
            checkpointMesh.rotation.y += dt * 2;

            if (Math.hypot(car.x - checkpointMesh.position.x, car.z - checkpointMesh.position.z) < 5.2) {
                checkpointsPassed++;
                scoreVal.textContent = checkpointsPassed;
                raceTimer = Math.min(60, raceTimer + 12);
                playCollectSound();
                placeNextCheckpoint();
            }

            if (raceTimer <= 0) {
                finishRace();
            }
        }

        drawMinimap();
    }

    // Kamera pozitsiyasi
    const backX = Math.sin(car.heading);
    const backZ = Math.cos(car.heading);

    if (cameraMode === 0) {
        // Tashqi kuzatuv kamerasi
        const targetCamX = car.x + backX * 9.5;
        const targetCamY = car.y + 4.4;
        const targetCamZ = car.z + backZ * 9.5;
        camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), 0.14);
        camera.lookAt(car.x - backX * 6, car.y + 1.5, car.z - backZ * 6);
    } else {
        // Kapot ustidan birinchi shaxs kamerasi
        camera.position.set(car.x - backX * 0.4, car.y + 1.85, car.z - backZ * 0.4);
        camera.lookAt(car.x - backX * 20, car.y + 1.5, car.z - backZ * 20);
    }

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
