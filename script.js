// Create Scene
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / 250, 0.1, 1000);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, 250);
document.getElementById("three-container").appendChild(renderer.domElement);

// Sphere (represents farm system)
const geometry = new THREE.SphereGeometry(1, 32, 32);
const material = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
const sphere = new THREE.Mesh(geometry, material);
scene.add(sphere);

// Light
const light = new THREE.PointLight(0xffffff, 1);
light.position.set(5, 5, 5);
scene.add(light);

// Camera position
camera.position.z = 3;

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    sphere.rotation.y += 0.01;
    renderer.render(scene, camera);
}
animate();

// Pump Control Logic
let pumpOn = false;

document.getElementById("pump-toggle").onclick = () => {
    pumpOn = !pumpOn;

    // Update text
    document.getElementById("pump-status").innerText = pumpOn ? "ON" : "OFF";
    document.getElementById("pump-toggle").innerText = pumpOn ? "Turn Pump OFF" : "Turn Pump ON";

    // Change 3D color
    sphere.material.color.set(pumpOn ? 0x0000ff : 0x00ff00);
};

// Responsive Fix
window.addEventListener("resize", () => {
    renderer.setSize(window.innerWidth, 250);
    camera.aspect = window.innerWidth / 250;
    camera.updateProjectionMatrix();
});