export async function run(args) {

    const { location } = args

    const weather = await getWeather(location);

    if (weather.error) {
        return "Error: " +  weather.error;
    }

    let raining = ''
    if (weather.rain > 0) {
        raining = 'raining '
    }
    if (weather.showers > 0) {
        raining = 'showers '
    }
    if (weather.snowfall > 0) {
        raining = 'snowfall '
    }

    return `
        The weather for: ${location}
        Temperature: ${weather.temperature} ${weather.units.temperature}
        Humidity: ${weather.humidity} ${weather.units.humidity}
        Pressure: ${weather.pressure} ${weather.units.pressure}
        Wind Speed: ${weather.wind_speed} ${weather.units.wind_speed}
        Precipitation: ${weather.precipitation} ${raining}
    `;
}

async function getWeather(city) {
    try {
        // 1. Geocode city → lat/lon
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;

        const geoRes = await fetch(geoUrl);
        const geoData = await geoRes.json();

        if (!geoData.results || geoData.results.length === 0) {
            return { error: `Location not found: ${city}` };
        }

        const location = geoData.results[0];
        const { latitude, longitude, name, country } = location;

        // 2. Fetch current weather
        const weatherUrl =
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
            `&current=temperature_2m,relative_humidity_2m,pressure_msl,wind_speed_10m,precipitation,rain,showers,snowfall`;

        const weatherRes = await fetch(weatherUrl);
        const weatherData = await weatherRes.json();

        const current = weatherData.current;

        return {
            location: `${name}, ${country}`,
            temperature: current.temperature_2m,
            humidity: current.relative_humidity_2m,
            pressure: current.pressure_msl,
            wind_speed: current.wind_speed_10m,
            precipitation: current.precipitation,
            rain: current.rain,
            showers: current.showers,
            snowfall: current.snowfall,
            units: {
                temperature: "°C",
                humidity: "%",
                pressure: "hPa",
                wind_speed: "km/h"
            }
        };

    } catch (err) {
        return { error: err.message };
    }
}