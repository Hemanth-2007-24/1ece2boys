// --- NAVIGATION & UI INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  const profileBtn = document.getElementById('profile-button');
  const monitorBtn = document.getElementById('monitor-button');
  const pumpToggleBtn = document.getElementById('pump-toggle');
  const connectBtn = document.getElementById('connect-arduino');

  // 1. Navigation: User Icon -> Profile Page
  if (profileBtn) {
    profileBtn.addEventListener('click', () => {
      // UPDATED LINK for static site
      window.location.href = '/profile.html';
    });
  }

  // 2. Navigation: Monitor Icon -> AI Monitor Page (the new index.html)
  if (monitorBtn) {
    monitorBtn.addEventListener('click', () => {
      // UPDATED LINK for static site
      window.location.href = '/index.html';
    });
  }

  // 3. Pump Toggle Button Logic
  let pumpState = false;
  if (pumpToggleBtn) {
    pumpToggleBtn.addEventListener('click', () => {
      pumpState = !pumpState;
      pumpToggleBtn.innerHTML = pumpState ? "🚰 Turn Pump OFF" : "🚰 Turn Pump ON";
      pumpToggleBtn.style.backgroundColor = pumpState ? "#ef4444" : "";
      togglePump(pumpState); // Send serial command
    });
  }

  // 4. Connect to Arduino button
  if(connectBtn) {
    connectBtn.addEventListener('click', connectArduino);
  }

  // 5. Initialize Three.js background
  if (document.getElementById('three-container')) {
    initThreeJS();
  }
});


// --- ARDUINO WEB SERIAL API (Requires Chrome/Edge & HTTPS) ---
let port, reader, writer;

async function connectArduino() {
  if ("serial" in navigator) {
    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });

      const decoder = new TextDecoderStream();
      port.readable.pipeTo(decoder.writable);
      reader = decoder.readable.getReader();
      
      const encoder = new TextEncoderStream();
      encoder.readable.pipeTo(port.writable);
      writer = encoder.writable.getWriter();
      
      alert("Arduino Connected!");
      document.getElementById('connect-arduino').style.display = 'none'; // Hide button after connect
      readLoop();
    } catch (err) {
      console.error('Serial connection failed:', err);
      alert('Failed to connect. Please select the correct port.');
    }
  } else {
    alert("Web Serial API not supported in your browser. Please use Google Chrome or Microsoft Edge.");
  }
}

async function readLoop() {
  while (true) {
    try {
      const { value, done } = await reader.read();
      if (done) {
        reader.releaseLock();
        break;
      }
      if (value) {
        parseData(value.trim());
      }
    } catch (error) {
      console.error("Error reading from serial port:", error);
      break;
    }
  }
}

function parseData(raw) {
  // Example data format: "L:300,M:45,P:0"
  console.log("Received:", raw);
  const parts = raw.split(',');
  parts.forEach(part => {
    const [key, val] = part.split(':');
    const el = (id) => document.getElementById(id);
    if (key === 'L' && el('light-intensity')) el('light-intensity').textContent = val + ' lux';
    if (key === 'M' && el('soil-moisture')) el('soil-moisture').textContent = val + '%';
    if (key === 'P' && el('pump-status')) el('pump-status').textContent = val === '1' ? 'ON' : 'OFF';
  });
}

async function togglePump(state) {
  if (writer) {
    await writer.write(state ? '1' : '0');
    console.log("Sent command to pump:", state ? '1' : '0');
  } else {
    alert("Arduino not connected. Cannot toggle pump.");
  }
}

// --- THREE.JS BACKGROUND ---
function initThreeJS() {
  const container = document.getElementById('three-container');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / 300, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true });
  
  renderer.setSize(window.innerWidth, 300); 
  container.appendChild(renderer.domElement);

  const geometry = new THREE.OctahedronGeometry(2, 0);
  const material = new THREE.MeshBasicMaterial({ color: 0x00ffcc, wireframe: true });
  const sphere = new THREE.Mesh(geometry, material);
  scene.add(sphere);

  camera.position.z = 5;

  function animate() {
    requestAnimationFrame(animate);
    sphere.rotation.x += 0.005;
    sphere.rotation.y += 0.005;
    renderer.render(scene, camera);
  }
  animate();
}