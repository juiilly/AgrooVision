import { getMarketOverview } from '../services/market.service.js';

export const getMarket = async (req, res, next) => {
  try {
    const data = await getMarketOverview();
    res.json(data);
  } catch (error) {
    next(error);
  }
};
