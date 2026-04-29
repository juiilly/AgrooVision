import { getWeatherSummary, getWeatherSummaryByQuery } from '../services/weather.service.js';

export const getWeather = async (req, res, next) => {
  try {
    if (req.query.q) {
      const summary = await getWeatherSummaryByQuery(String(req.query.q));
      return res.json(summary);
    }

    const lat = Number(req.query.lat || 20.0);
    const lng = Number(req.query.lng || 73.8);
    const summary = await getWeatherSummary(lat, lng);
    return res.json(summary);
  } catch (error) {
    return next(error);
  }
};
