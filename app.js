// Weathercode lookup table [cite: 831]
const weatherCodes = {
    0: { desc: "Clear sky", icon: "☀️" },
    1: { desc: "Mainly clear", icon: "🌤️" },
    2: { desc: "Partly cloudy", icon: "⛅" },
    3: { desc: "Overcast", icon: "☁️" },
    45: { desc: "Fog", icon: "🌫️" },
    51: { desc: "Light drizzle", icon: "🌧️" },
    61: { desc: "Light rain", icon: "🌦️" },
    71: { desc: "Light snow", icon: "🌨️" },
    95: { desc: "Thunderstorm", icon: "⛈️" }
};

let debounceTimer;

// Handle the click event using jQuery [cite: 424, 479]
$('#searchBtn').click(function() {
    const city = $('#cityInput').val().trim();

    // Task 4: Validation - fewer than 2 characters [cite: 845]
    if (city.length < 2) {
        $('#error-message').text("Please enter at least 2 characters.");
        return;
    }

    // Task 4: Debounce [cite: 846]
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        $('#error-message').text(""); // Clear errors
        fetchWeatherData(city);
    }, 500);
});

// The main Fetch API function using async/await [cite: 277]
async function fetchWeatherData(city) {
    // Turn ON skeleton loaders
    $('#current-weather').addClass('skeleton');
    $('#forecast-container').empty(); // clear old forecast
    for(let i=0; i<7; i++) {
        $('#forecast-container').append('<div class="forecast-card skeleton">Loading...</div>');
    }

    // Task 4: 10-second timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
        // 1. Geocoding API [cite: 824]
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
        const geoResponse = await fetch(geoUrl, { signal: controller.signal });

        if (!geoResponse.ok) throw new Error(`HTTP Error! Status: ${geoResponse.status}`); [cite: 284, 844]

        const geoData = await geoResponse.json(); [cite: 287]

        // Task 2: No city found error [cite: 825]
        if (!geoData.results || geoData.results.length === 0) {
            $('#error-message').text("City not found. Please try again.");
            $('#current-weather').removeClass('skeleton');
            return; // Stop execution
        }

        const lat = geoData.results[0].latitude;
        const lon = geoData.results[0].longitude;
        const resolvedCityName = geoData.results[0].name;
        const timezone = geoData.results[0].timezone;

        // 2. Weather API [cite: 826]
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,windspeed_10m&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;
        const weatherResponse = await fetch(weatherUrl, { signal: controller.signal });

        if (!weatherResponse.ok) throw new Error(`HTTP Error! Status: ${weatherResponse.status}`);

        const weatherData = await weatherResponse.json();

        // 3. Update UI & Remove Skeletons [cite: 828]
        $('#current-weather').removeClass('skeleton');
        $('#cityName').text(resolvedCityName);
        $('#currentTemp').text(weatherData.current_weather.temperature);
        $('#currentWind').text(weatherData.current_weather.windspeed);
        $('#currentHumidity').text(weatherData.hourly.relativehumidity_2m[0]);

        let code = weatherData.current_weather.weathercode;
        let condition = weatherCodes[code] ? weatherCodes[code].desc + " " + weatherCodes[code].icon : "Unknown";
        $('#currentCondition').text(condition);

        // Populate 7-day forecast
        $('#forecast-container').empty(); // Remove skeleton cards
        for (let i = 0; i < 7; i++) {
            let dayCode = weatherData.daily.weathercode[i];
            let dayIcon = weatherCodes[dayCode] ? weatherCodes[dayCode].icon : "❓";

            let cardHtml = `
                <div class="forecast-card">
                    <h4>Day ${i+1}</h4>
                    <p style="font-size: 24px;">${dayIcon}</p>
                    <p>H: ${weatherData.daily.temperature_2m_max[i]}°</p>
                    <p>L: ${weatherData.daily.temperature_2m_min[i]}°</p>
                </div>
            `;
            $('#forecast-container').append(cardHtml); [cite: 699, 770]
        }

        clearTimeout(timeoutId); // Clear timeout since we succeeded

        // 4. Task 3: jQuery AJAX for Time [cite: 835-838]
        fetchLocalTime(timezone);

    } catch (error) {
        // Handle both Fetch errors and Abort timeouts
        if (error.name === 'AbortError') {
            $('#error-message').text("Request timed out. Please try again.");
        } else {
            $('#error-message').text("Network error: " + error.message);
        }
        $('#current-weather').removeClass('skeleton');
        $('#forecast-container').empty();
    }
}

// jQuery AJAX Method [cite: 838]
function fetchLocalTime(timezoneString) {
    if (!timezoneString) {
        $('#localTime').text(new Date().toLocaleTimeString()); // Fallback [cite: 838]
        return;
    }

    const timeUrl = `https://worldtimeapi.org/api/timezone/${timezoneString}`;

    // Using jQuery's chained methods [cite: 838]
    $.getJSON(timeUrl)
        .done(function(data) {
            // Extract just the time portion from the datetime string
            const timeString = data.datetime.substring(11, 16);
            $('#localTime').text(timeString);
        })
        .fail(function() {
            $('#localTime').text(new Date().toLocaleTimeString()); // Fallback on failure
        })
        .always(function() {
            console.log("Time API request completed at: " + new Date().toISOString()); [cite: 838]
        });
}