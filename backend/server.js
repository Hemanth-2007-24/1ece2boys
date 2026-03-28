document.addEventListener('DOMContentLoaded', () => {

    const soilMoistureElement = document.getElementById('soil-moisture');
    const lightIntensityElement = document.getElementById('light-intensity');
    const pumpStatusElement = document.getElementById('pump-status');
    const pumpToggleButton = document.getElementById('pump-toggle');
    const statusMessageElement = document.getElementById('status-message');

    const backendUrl = 'YOUR_ONRENDER_BACKEND_URL'; // Replace with your actual Onrender URL

    // Function to update the dashboard with new data
    function updateDashboard(data) {
        soilMoistureElement.textContent = `${data.soil_moisture}%`;
        lightIntensityElement.textContent = `${data.light_intensity} lux`;
        pumpStatusElement.textContent = data.pump_status ? 'ON' : 'OFF';

        // Update pump button text and class based on pump status
        if (data.pump_status) {
            pumpToggleButton.innerText = 'Turn Pump OFF';
        } else {
            pumpToggleButton.innerText = 'Turn Pump ON';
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

    // Fetch data from the backend
    async function fetchData() {
        try {
            const response = await fetch(`${backendUrl}/api/data`);
            const data = await response.json();
            updateDashboard(data);
        } catch (error) {
            console.error('Error fetching data:', error);
            statusMessageElement.textContent = 'Error connecting to the server.';
        }
    }

    // Fetch data every 3 seconds to simulate real-time updates
    setInterval(fetchData, 3000);

    // Control Panel Logic
    pumpToggleButton.addEventListener('click', async () => {
        try {
            const response = await fetch(`${backendUrl}/api/pump`, {
                method: 'POST',
            });
            const data = await response.json();
            // Immediately update the UI for a responsive feel
            const currentData = {
                soil_moisture: parseInt(soilMoistureElement.textContent),
                light_intensity: parseInt(lightIntensityElement.textContent),
                pump_status: data.pump_status
            };
            updateDashboard(currentData);
        } catch (error) {
            console.error('Error toggling pump:', error);
        }
    });

    // Initial data fetch
    fetchData();
});
