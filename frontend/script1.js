// Modal control
function showModal(type) {
  document.getElementById('modal-overlay').classList.add('active');
  document.getElementById('modal-login').style.display = type === 'login' ? 'block' : 'none';
  document.getElementById('modal-signup').style.display = type === 'signup' ? 'block' : 'none';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

// Copy code blocks
function copyCode(id) {
  const text = document.getElementById(id).innerText;
  navigator.clipboard.writeText(text).then(() => {
    alert('Copied to clipboard!');
  });
}

// Logout (placeholder)
function logout() {
  alert('Logged out.');
}

// Arduino Web Serial (requires Chrome/Edge)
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
    if (key === 'L' && el('light-val')) el('light-val').textContent = val;
    if (key === 'M' && el('moisture-val')) el('moisture-val').textContent = val;
    if (key === 'P' && el('pump-status')) el('pump-status').textContent = val === '1' ? 'ON' : 'OFF';
  });
}

async function togglePump(state) {
  if (writer) await writer.write(state ? '1' : '0');
}