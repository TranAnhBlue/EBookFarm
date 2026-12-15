const axios = require('axios');

const cache = new Map();
const TTL = 15 * 60 * 1000;

async function getCurrentWeather(center) {
  const lat = center?.lat;
  const lng = center?.lng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    const error = new Error('Vùng trồng chưa có tọa độ hợp lệ.');
    error.status = 400;
    throw error;
  }
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < TTL) return cached.data;
  const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
    params: { latitude: lat.toFixed(3), longitude: lng.toFixed(3), current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code', timezone: 'auto' },
    timeout: 10000,
  });
  const current = response.data?.current;
  if (!current || !Number.isFinite(current.temperature_2m)) throw new Error('Dữ liệu thời tiết không hợp lệ.');
  const data = {
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    wind: current.wind_speed_10m,
    weatherCode: current.weather_code,
    measuredAt: current.time,
    timezone: response.data.timezone,
    fetchedAt: new Date().toISOString(),
    source: 'Open-Meteo',
  };
  cache.set(key, { timestamp: Date.now(), data });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return data;
}

module.exports = { getCurrentWeather };
