// Wait for the DOM to be fully loaded before running the script
document.addEventListener('DOMContentLoaded', () => {

    // Get references to the HTML elements we need to interact with
    const soilMoistureElement = document.getElementById('soil-moisture');
    const lightIntensityElement = document.getElementById('light-intensity');
    const pumpStatusElement = document.getElementById('pump-status');
    const pumpToggleButton = document.getElementById('pump-toggle');
    const statusMessageElement = document.getElementById('status-message');

    let pumpOn = false; // Initial state of the pump

    // Function to update the dashboard with new data
    function updateDashboard(data) {
        soilMoistureElement.textContent = `${data.soil_moisture}%`;
        lightIntensityElement.textContent = `${data.light_intensity} lux`;
        pumpStatusElement.textContent = data.pump_status ? 'ON' : 'OFF';

        // Update pump button text and class based on pump status
        if (data.pump_status) {
            pumpToggleButton.textContent = 'Turn Pump OFF';
            pumpToggleButton.classList.add('off');
        } else {
            pumpToggleButton.textContent = 'Turn Pump ON';
            pumpToggleButton.classList.remove('off');
        }

        // Update plant status message based on soil moisture
        if (data.soil_moisture < 30) {
            statusMessageElement.textContent = 'Needs Water';
        } else if (data.soil_moisture > 70) {
            statusMessageElement.textContent = 'Overwatered';
        } else {
            statusMessageElement.textContent = 'Healthy';
        }
    }

    // --- Mock Data Fetching ---
    // In a real application, you would fetch this data from your backend (e.g., Firebase or a Node.js API)
    function fetchMockData() {
        // Simulate some random data for demonstration
        const mockData = {
            soil_moisture: Math.floor(Math.random() * 100),
            light_intensity: Math.floor(Math.random() * 1000),
            pump_status: pumpOn
        };
        updateDashboard(mockData);
    }

    // Fetch data every 3 seconds to simulate real-time updates
    setInterval(fetchMockData, 3000);

    // --- Control Panel Logic ---
    pumpToggleButton.addEventListener('click', () => {
        pumpOn = !pumpOn; // Toggle the pump state

        // In a real application, you would send a request to your backend to update the pump status
        console.log(`Pump turned ${pumpOn ? 'ON' : 'OFF'}`);

        // Immediately update the UI for a responsive feel
        const currentData = {
            soil_moisture: parseInt(soilMoistureElement.textContent),
            light_intensity: parseInt(lightIntensityElement.textContent),
            pump_status: pumpOn
        };
        updateDashboard(currentData);
    });

    // Initial data fetch
    fetchMockData();
});