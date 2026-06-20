// --- DOM Element Selection ---
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error');
const weatherContent = document.getElementById('weather-content');

/**
 * Main function triggered by the Search button.
 * Validates input, shows loading state, and orchestrates API calls.
 */
async function handleSearch() {
    const city = cityInput.value.trim();
    if (!city) return;

    showLoading();

    try {
        // Step 1: Get coordinates
        const geoData = await getCoordinates(city);
        
        // Handle city not found
        if (!geoData.results || geoData.results.length === 0) {
            showError(`City "${city}" not found. Please try again.`);
            return;
        }

        const location = geoData.results[0];
        
        // Step 2: Fetch weather using coordinates
        const weatherData = await getWeather(location.latitude, location.longitude);

        // Step 3: Update DOM
        displayCurrentWeather(weatherData, location.name, location.country);
        displayForecast(weatherData.daily);
        
        showWeather();
    } catch (error) {
        showError('Network error. Failed to fetch weather data.');
        console.error(error);
    }
}

/**
 * Fetches city coordinates using the Open-Meteo Geocoding API.
 */
async function getCoordinates(city) {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en`);
    if (!response.ok) throw new Error('Geocoding API failed');
    return await response.json();
}

/**
 * Fetches current weather and 5-day forecast using coordinates.
 * Includes uv_index_max for the stats row requirement.
 */
async function getWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code,uv_index_max&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Weather API failed');
    return await response.json();
}

/**
 * Updates the DOM with the current weather data.
 */
function displayCurrentWeather(data, cityName, country) {
    const current = data.current;
    const weatherInfo = getWeatherDescription(current.weather_code);

    // Update hero section
    document.getElementById('weather-icon').textContent = weatherInfo.icon;
    // Format location nicely (if country is empty, just show city)
    document.getElementById('city-name').textContent = country ? `${cityName}, ${country}` : cityName;
    document.getElementById('temperature').textContent = `${Math.round(current.temperature_2m)}°C`;
    document.getElementById('description').textContent = weatherInfo.desc;

    // Update stats row
    document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
    document.getElementById('wind').textContent = `${current.wind_speed_10m} km/h`;

    // Calculate UV Index descriptive string from daily max
    let uvText = "Low";
    if (data.daily && data.daily.uv_index_max) {
        const uvValue = data.daily.uv_index_max[0];
        if (uvValue >= 3 && uvValue < 6) uvText = "Moderate";
        else if (uvValue >= 6 && uvValue < 8) uvText = "High";
        else if (uvValue >= 8) uvText = "Very High";
    }
    document.getElementById('uv-index').textContent = uvText;
}

/**
 * Updates the DOM with the 5-day forecast.
 */
function displayForecast(daily) {
    const forecastList = document.getElementById('forecast-list');
    forecastList.innerHTML = ''; // Clear previous data

    // Loop through the next 5 days
    for (let i = 0; i < 5; i++) {
        const dateObj = new Date(daily.time[i]);
        
        // Determine day name (e.g., 'Today' for the first item)
        let dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
        if (i === 0) dayName = 'Today';

        const weatherInfo = getWeatherDescription(daily.weather_code[i]);
        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);

        // Create and append the forecast row
        const row = document.createElement('div');
        row.className = 'forecast-row';
        row.innerHTML = `
            <span class="forecast-day">${dayName}</span>
            <span class="forecast-icon">${weatherInfo.icon}</span>
            <span class="forecast-temp"><strong>${maxTemp}°</strong> / ${minTemp}°</span>
        `;
        forecastList.appendChild(row);
    }
}

/**
 * Converts a WMO weather code into a human-readable description and emoji.
 */
function getWeatherDescription(code) {
    const weatherCodes = {
        0: { desc: 'Clear sky', icon: '☀️' },
        1: { desc: 'Mainly clear', icon: '🌤️' },
        2: { desc: 'Partly cloudy', icon: '⛅' },
        3: { desc: 'Overcast', icon: '☁️' },
        45: { desc: 'Foggy', icon: '🌫️' },
        48: { desc: 'Depositing rime fog', icon: '🌫️' },
        51: { desc: 'Light drizzle', icon: '🌧️' },
        53: { desc: 'Moderate drizzle', icon: '🌧️' },
        55: { desc: 'Dense drizzle', icon: '🌧️' },
        61: { desc: 'Slight rain', icon: '🌦️' },
        63: { desc: 'Moderate rain', icon: '🌧️' },
        65: { desc: 'Heavy rain', icon: '🌧️' },
        71: { desc: 'Slight snow', icon: '🌨️' },
        73: { desc: 'Moderate snow', icon: '❄️' },
        75: { desc: 'Heavy snow', icon: '❄️' },
        80: { desc: 'Slight rain showers', icon: '🌦️' },
        81: { desc: 'Moderate rain showers', icon: '🌧️' },
        82: { desc: 'Violent rain showers', icon: '⛈️' },
        95: { desc: 'Thunderstorm', icon: '⛈️' }
    };
    return weatherCodes[code] || { desc: 'Unknown', icon: '❓' };
}

// --- UI Utility Functions ---

function showLoading() {
    loadingDiv.classList.remove('hidden');
    errorDiv.classList.add('hidden');
    weatherContent.classList.add('hidden');
}

function showWeather() {
    loadingDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
    weatherContent.classList.remove('hidden');
}

function showError(message) {
    loadingDiv.classList.add('hidden');
    weatherContent.classList.add('hidden');
    errorDiv.classList.remove('hidden');
    errorDiv.textContent = message;
}

// --- Event Listeners ---

searchBtn.addEventListener('click', handleSearch);

// Allow searching by pressing the Enter key
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});

// --- Bonus Feature: Geolocation on Page Load ---
window.onload = () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                showLoading();
                try {
                    const lat = position.coords.latitude;
                    const lon = position.coords.longitude;
                    const weatherData = await getWeather(lat, lon);
                    
                    displayCurrentWeather(weatherData, "Local Weather", "");
                    displayForecast(weatherData.daily);
                    showWeather();
                } catch (error) {
                    // Fallback to default search if API fails
                    cityInput.value = "Lagos";
                    handleSearch();
                }
            }, 
            () => {
                // Fallback to default city if user denies location
                cityInput.value = "Lagos";
                handleSearch();
            }
        );
    } else {
        cityInput.value = "Lagos";
        handleSearch();
    }
};