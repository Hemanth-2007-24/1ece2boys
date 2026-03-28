// --- NAVIGATION & UI INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  const profileBtn = document.getElementById('profile-button');
  const settingsBtn = document.getElementById('settings-button');
  const pumpToggleBtn = document.getElementById('pump-toggle');

  // 1. Navigation: Click User Icon -> Goes to Profile Page
  if (profileBtn) {
    profileBtn.addEventListener('click', () => {
      // Static site routing needs the .html extension
      window.location.href = '/profile.html';
    });
  }

  // 2. Navigation: Click Settings Icon -> Goes to CyberBunker Monitor (inde.html)
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      // Static site routing needs the .html extension
      window.location.href = '/inde.html';
    });
  }

  // 3. Pump Toggle Button Logic
  let pumpState = false;
  if (pumpToggleBtn) {
    pumpToggleBtn.addEventListener('click', () => {
      pumpState = !pumpState;
      if (pumpState) {
        pumpToggleBtn.innerHTML = "🚰 Turn Pump OFF";
        pumpToggleBtn.style.backgroundColor = "#ef4444"; // Red indicating it's active
        togglePump(true); // Send serial command
      } else {
        pumpToggleBtn.innerHTML = "🚰 Turn Pump ON";
        pumpToggleBtn.style.backgroundColor = ""; // Back to default
        togglePump(false); // Send serial command
      }
    });
  }

  // Initialize Three.js if the container is present
  if (document.getElementById('three-container')) {
    initThreeJS();
  }
});

// --- MODALS & UTILS ---
function showModal(type) {
  document.getElementById('modal-overlay').classList.add('active');
  document.getElementById('modal-login').style.display = type === 'login' ? 'block' : 'none';
  document.getElementById('modal-signup').style.display = type === 'signup' ? 'block' : 'none';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

function copyCode(id) {
  const text = document.getElementById(id).innerText;
  navigator.clipboard.writeText(text).then(() => {
    alert('Copied to clipboard!');
  });
}

function logout() {
  alert('Logged out.');
}

// --- ARDUINO WEB SERIAL API ---
let port, reader, writer;

async function connectArduino() {
  try {
    port = await navigator.serial.requestPort();
    await port.open({ baudRate: 9600 });

    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable);
    reader = decoder.readable.getReader();

    const encoder = new TextEncoderStream();
    encoder.readable.pipeTo(port.writable);
    writer = encoder.writable.getWriter();

    readLoop();
  } catch (err) {
    console.error('Serial connection failed:', err);
    alert('Failed to connect to Arduino. Ensure it is plugged in and you are using Chrome/Edge.');
  }
}

async function readLoop() {
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    parseData(value.trim());
  }
}

function parseData(raw) {
  const parts = raw.split(',');
  parts.forEach(part => {
    const [key, val] = part.split(':');
    const el = document.getElementById;
    if (key === 'L' && el('light-intensity')) el('light-intensity').textContent = val + ' lux';
    if (key === 'M' && el('soil-moisture')) el('soil-moisture').textContent = val + '%';
    if (key === 'P' && el('pump-status')) el('pump-status').textContent = val === '1' ? 'ON' : 'OFF';
  });
}

async function togglePump(state) {
  if (writer) {
    await writer.write(state ? '1' : '0');
  } else {
    console.warn("Cannot toggle pump: Arduino not connected.");
  }
}

// --- THREE.JS BACKGROUND (Basic implementation) ---
function initThreeJS() {
  const container = document.getElementById('three-container');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / 300, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true });
  
  // Set size based on container if you want a small widget, or full screen
  renderer.setSize(window.innerWidth, 300); 
  container.appendChild(renderer.domElement);

  // Create a spinning 3D element representing a water droplet / node
  const geometry = new THREE.OctahedronGeometry(2, 0);
  const material = new THREE.MeshBasicMaterial({ color: 0x00ffcc, wireframe: true });
  const sphere = new THREE.Mesh(geometry, material);
  scene.add(sphere);

  camera.position.z = 5;

  function animate() {
    requestAnimationFrame(animate);
    sphere.rotation.x += 0.01;
    sphere.rotation.y += 0.01;
    renderer.render(scene, camera);
  }
  animate();
}