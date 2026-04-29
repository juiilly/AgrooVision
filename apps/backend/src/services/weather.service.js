import { ApiError } from '../utils/api-error.js';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const weatherCodeMap = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Heavy rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm'
};

const round = (value) => Math.round(Number(value || 0));
const average = (values) => values.length ? values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length : 0;

const fetchJson = async (url) => {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AgroVision/1.0'
    }
  });

  if (!response.ok) {
    throw new ApiError(502, 'Unable to fetch live external data');
  }

  return response.json();
};

export const deriveCropHealth = ({ temperature, humidity, rainfall, windSpeed }) => {
  if (temperature >= 38 || rainfall <= 2 || humidity >= 88 || windSpeed >= 28) {
    return 'Critical';
  }

  if (temperature >= 33 || rainfall <= 8 || humidity >= 78 || windSpeed >= 18) {
    return 'Risk';
  }

  return 'Healthy';
};

const getRiskLevel = (value, thresholds) => {
  if (value >= thresholds.high) return 'high';
  if (value >= thresholds.medium) return 'medium';
  return 'low';
};

const getCurrentHourIndex = (payload) => {
  const currentTime = payload.current?.time;
  const times = payload.hourly?.time || [];
  const exactIndex = times.indexOf(currentTime);
  if (exactIndex >= 0) return exactIndex;

  const now = Date.parse(currentTime || new Date().toISOString());
  const closestIndex = times.findIndex((time) => Date.parse(time) >= now);
  return closestIndex >= 0 ? closestIndex : 0;
};

const toUpcomingHourly = (payload) => {
  const start = getCurrentHourIndex(payload);
  const end = Math.min(start + 12, payload.hourly.time.length);
  return payload.hourly.time.slice(start, end).map((time, index) => {
    const sourceIndex = start + index;
    return {
      time,
      temperature: round(payload.hourly.temperature_2m[sourceIndex]),
      humidity: round(payload.hourly.relative_humidity_2m[sourceIndex]),
      rainfall: Number(payload.hourly.precipitation[sourceIndex] || 0),
      rainChance: round(payload.hourly.precipitation_probability[sourceIndex] || 0),
      condition: weatherCodeMap[payload.hourly.weather_code?.[sourceIndex]] || 'Unknown'
    };
  });
};

const toDailyForecast = (payload) =>
  payload.daily.time.map((time, index) => ({
    date: time,
    maxTemperature: round(payload.daily.temperature_2m_max[index]),
    minTemperature: round(payload.daily.temperature_2m_min[index]),
    rainfall: Number(payload.daily.precipitation_sum[index] || 0),
    rainChance: round(payload.daily.precipitation_probability_max[index] || 0),
    condition: weatherCodeMap[payload.daily.weather_code[index]] || 'Unknown'
  }));

const buildWeatherAlerts = ({ current, hourly, daily }) => {
  const alerts = [];
  const next12MaxTemp = Math.max(...hourly.map((item) => item.temperature), current.temperature);
  const next12MinHumidity = Math.min(...hourly.map((item) => item.humidity), current.humidity);
  const next12MaxRainChance = Math.max(...hourly.map((item) => item.rainChance), 0);
  const next12Rainfall = hourly.reduce((sum, item) => sum + Number(item.rainfall || 0), 0);
  const nextDay = daily[1] || daily[0];

  if (next12Rainfall <= 2 && nextDay?.rainfall <= 3) {
    alerts.push({
      type: 'drought',
      level: 'high',
      message: 'Very low rain expected through the next day. Irrigation should be planned immediately.'
    });
  }

  if (next12MaxTemp >= 38) {
    alerts.push({
      type: 'heat',
      level: 'high',
      message: 'Heat stress is expected during the next 12 hours. Protect sensitive crops and avoid midday spraying.'
    });
  }

  if (average(hourly.map((item) => item.humidity)) >= 78) {
    alerts.push({
      type: 'pest',
      level: 'medium',
      message: 'Humidity remains elevated, increasing fungal and pest pressure across vulnerable fields.'
    });
  }

  if (next12MaxRainChance >= 80 || next12Rainfall >= 15) {
    alerts.push({
      type: 'storm',
      level: 'medium',
      message: 'Rain probability is high over the next 12 hours. Delay harvesting or uncovered transport where possible.'
    });
  }

  if (next12MinHumidity <= 28) {
    alerts.push({
      type: 'dry-air',
      level: 'medium',
      message: 'Air is expected to stay very dry. Crop water loss may accelerate during daylight hours.'
    });
  }

  return alerts;
};

const buildRecommendations = ({ current, hourly, daily, cropHealth }) => {
  const next12MaxTemp = Math.max(...hourly.map((item) => item.temperature), current.temperature);
  const next12Rainfall = hourly.reduce((sum, item) => sum + Number(item.rainfall || 0), 0);
  const next12MaxRainChance = Math.max(...hourly.map((item) => item.rainChance), 0);
  const avgHumidity = round(average(hourly.map((item) => item.humidity)));

  const irrigation =
    next12Rainfall <= 2 && next12MaxTemp >= 34
      ? 'Irrigate before early afternoon. The next 12 hours look hot and dry with limited rain support.'
      : next12MaxRainChance >= 70
        ? 'Delay major irrigation for now. Forecast rain may reduce water demand in the next 12 hours.'
        : avgHumidity < 45
          ? 'Use light irrigation in the early morning and check topsoil moisture again by evening.'
          : 'Current moisture outlook is acceptable. Recheck after the next forecast update.';

  const fertilizer =
    cropHealth === 'Critical'
      ? 'Avoid heavy fertilizer application while the crop is under stress. Stabilize moisture and temperature exposure first.'
      : avgHumidity >= 75
        ? 'Use balanced fertilizer carefully and monitor for fungal pressure before the next spray cycle.'
        : next12RainChance >= 60
          ? 'If top dressing is planned, wait until the heavier rain window passes to avoid nutrient wash-off.'
          : 'Conditions are acceptable for a balanced nutrient program.';

  const fieldwork =
    next12MaxRainChance >= 75
      ? 'Postpone transport, spraying, and open-field drying operations until the rain window clears.'
      : next12MaxTemp >= 37
        ? 'Schedule labor-heavy field work in the morning and avoid peak afternoon heat.'
        : 'Field operations can continue with normal precautions.';

  const cropAdvice =
    next12MaxTemp > 34
      ? ['Cotton', 'Millet', 'Sorghum']
      : current.temperature > 24
        ? ['Rice', 'Maize', 'Tomato']
        : ['Wheat', 'Barley', 'Mustard'];

  return { irrigation, fertilizer, fieldwork, cropAdvice };
};

export const geocodeLocation = async (query) => {
  const params = new URLSearchParams({
    name: query,
    count: '1',
    language: 'en',
    format: 'json'
  });

  const payload = await fetchJson(`${GEOCODING_URL}?${params.toString()}`);
  const result = payload.results?.[0];

  if (!result) {
    throw new ApiError(404, `No location found for "${query}"`);
  }

  return {
    name: [result.name, result.admin1, result.country].filter(Boolean).join(', '),
    latitude: result.latitude,
    longitude: result.longitude,
    timezone: result.timezone,
    country: result.country
  };
};

export const getWeatherSummary = async (lat, lng, locationName = null) => {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    timezone: 'auto',
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code',
    hourly: 'temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
    forecast_days: '7'
  });

  const payload = await fetchJson(`${FORECAST_URL}?${params.toString()}`);
  const hourly = toUpcomingHourly(payload);
  const daily = toDailyForecast(payload);

  const current = {
    temperature: round(payload.current.temperature_2m),
    humidity: round(payload.current.relative_humidity_2m),
    rainfall: Number(payload.current.precipitation || daily[0]?.rainfall || 0),
    windSpeed: round(payload.current.wind_speed_10m),
    condition: weatherCodeMap[payload.current.weather_code] || 'Unknown'
  };

  const cropHealth = deriveCropHealth({
    temperature: Math.max(current.temperature, ...hourly.map((item) => item.temperature)),
    humidity: Math.max(current.humidity, ...hourly.map((item) => item.humidity)),
    rainfall: daily[0]?.rainfall ?? current.rainfall,
    windSpeed: current.windSpeed
  });

  const alerts = buildWeatherAlerts({ current, hourly, daily });
  const recommendations = buildRecommendations({ current, hourly, daily, cropHealth });

  return {
    source: 'open-meteo',
    lastUpdated: new Date().toISOString(),
    location: {
      lat,
      lng,
      city: locationName || `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
      timezone: payload.timezone
    },
    ...current,
    cropHealth,
    alerts,
    risks: {
      pest: getRiskLevel(Math.max(current.humidity, ...hourly.map((item) => item.humidity)), { medium: 65, high: 80 }),
      drought: (daily[0]?.rainfall ?? current.rainfall) <= 3 ? 'high' : (daily[0]?.rainfall ?? current.rainfall) <= 8 ? 'medium' : 'low',
      flood: (daily[0]?.rainfall ?? current.rainfall) >= 25 ? 'high' : (daily[0]?.rainfall ?? current.rainfall) >= 12 ? 'medium' : 'low'
    },
    recommendations,
    forecasts: {
      hourly,
      daily
    }
  };
};

export const getWeatherSummaryByQuery = async (query) => {
  const location = await geocodeLocation(query);
  return getWeatherSummary(location.latitude, location.longitude, location.name);
};

export const getWeatherForLocations = async (locations) =>
  Promise.all(
    locations.map(async (location) => ({
      id: location.id,
      weather: await getWeatherSummary(location.location.lat, location.location.lng, location.name)
    }))
  );
