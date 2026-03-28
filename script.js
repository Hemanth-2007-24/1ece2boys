// Scene
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / 260, 0.1, 1000);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, 260);
document.getElementById("three-container").appendChild(renderer.domElement);

// Geometry
const geometry = new THREE.SphereGeometry(1, 32, 32);

// Material (blue-green theme)
const material = new THREE.MeshStandardMaterial({
    color: 0x00ffcc,
    metalness: 0.6,
    roughness: 0.3
});

const sphere = new THREE.Mesh(geometry, material);
scene.add(sphere);

// Lighting
const light1 = new THREE.PointLight(0x00ffff, 1);
light1.position.set(5, 5, 5);
scene.add(light1);

const light2 = new THREE.PointLight(0x00ff99, 1);
light2.position.set(-5, -5, 5);
scene.add(light2);

// Camera position
camera.position.z = 3;

// Animation
function animate() {
    requestAnimationFrame(animate);

    sphere.rotation.y += 0.01;
    sphere.rotation.x += 0.004;

    renderer.render(scene, camera);
}
animate();

// Pump logic
let pumpOn = false;

document.getElementById("pump-toggle").onclick = () => {
    pumpOn = !pumpOn;

    document.getElementById("pump-status").innerText = pumpOn ? "ON" : "OFF";
    document.getElementById("pump-toggle").innerText = pumpOn ? "Turn Pump OFF" : "Turn Pump ON";

    // Color change
    sphere.material.color.set(pumpOn ? 0x0066ff : 0x00ffcc);
};

// Responsive
window.addEventListener("resize", () => {
    renderer.setSize(window.innerWidth, 260);
    camera.aspect = window.innerWidth / 260;
    camera.updateProjectionMatrix();
});