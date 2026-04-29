import { store } from '../models/store.js';
import { getAnalytics, getFarmsForUser, getSoilHealthForFarm } from '../services/farm.service.js';
import { getMarketOverview } from '../services/market.service.js';
import { getWeatherSummary } from '../services/weather.service.js';

export const getDashboard = async (req, res, next) => {
  try {
    const farms = getFarmsForUser(req.user);
    const primaryFarm = farms[0];
    const weather = primaryFarm
      ? await getWeatherSummary(primaryFarm.location.lat, primaryFarm.location.lng, primaryFarm.name)
      : null;
    const market = await getMarketOverview();
    const soil = primaryFarm ? getSoilHealthForFarm(primaryFarm.id) : null;

    const alerts = [
      ...(weather?.alerts || []),
      ...market.forecast
        .filter((item) => item.delta < 0)
        .map((item) => ({
          type: 'market',
          severity: 'medium',
          title: `${item.crop} prices are softening`,
          description: item.recommendation
        })),
      ...store.inventory
        .filter((item) => item.quantityTons < 5)
        .map((item) => ({
          type: 'inventory',
          severity: 'high',
          title: `${item.crop} stock is running low`,
          description: `Warehouse ${item.warehouse} is below the preferred threshold.`
        }))
    ];

    res.json({
      weather,
      market,
      soil,
      farms,
      shipments: store.shipments,
      inventory: store.inventory,
      alerts,
      analytics: getAnalytics(farms),
      quickActions: [
        { label: 'Add Farm', route: '/farms' },
        { label: 'Add Inventory', route: '/inventory' },
        { label: 'Track Shipment', route: '/supply-chain' },
        { label: 'Review Market', route: '/market' }
      ],
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
};
