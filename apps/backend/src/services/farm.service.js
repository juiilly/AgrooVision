import crypto from 'crypto';
import { store } from '../models/store.js';
import { db } from '../utils/database.js';
import { ApiError } from '../utils/api-error.js';
import { deriveCropHealth, getWeatherSummary } from './weather.service.js';

export const getFarmsForUser = (user) =>
  user.role === 'admin' ? store.farms : store.farms.filter((farm) => farm.ownerId === user.id);

export const createFarm = (user, payload) => {
  const farm = {
    id: `farm_${crypto.randomUUID().slice(0, 8)}`,
    ownerId: user.id,
    name: payload.name.trim(),
    cropType: payload.cropType.trim(),
    soilType: payload.soilType.trim(),
    landSize: Number(payload.landSize),
    location: {
      lat: Number(payload.lat),
      lng: Number(payload.lng),
      region: payload.region.trim()
    },
    historicalPerformance: [
      {
        season: `Season ${new Date().getFullYear()}`,
        yieldTons: Number(payload.initialYield || 0),
        profit: Number(payload.initialProfit || 0)
      }
    ]
  };

  db.push('farms', farm);
  return farm;
};

export const updateFarm = (user, farmId, payload) => {
  const existing = store.farms.find((item) => item.id === farmId);
  if (!existing) {
    throw new ApiError(404, 'Farm not found');
  }

  if (user.role !== 'admin' && existing.ownerId !== user.id) {
    throw new ApiError(403, 'You are not allowed to update this farm');
  }

  db.replace('farms', (farms) =>
    farms.map((farm) =>
      farm.id === farmId
        ? {
            ...farm,
            name: payload.name.trim(),
            cropType: payload.cropType.trim(),
            soilType: payload.soilType.trim(),
            landSize: Number(payload.landSize),
            location: {
              lat: Number(payload.lat),
              lng: Number(payload.lng),
              region: payload.region.trim()
            }
          }
        : farm
    )
  );

  return store.farms.find((item) => item.id === farmId);
};

export const deleteFarm = (user, farmId) => {
  const farm = store.farms.find((item) => item.id === farmId);
  if (!farm) {
    throw new ApiError(404, 'Farm not found');
  }

  if (user.role !== 'admin' && farm.ownerId !== user.id) {
    throw new ApiError(403, 'You are not allowed to remove this farm');
  }

  db.replace('farms', (farms) => farms.filter((item) => item.id !== farmId));
};

export const getSoilHealthForFarm = (farmId) => {
  const farm = store.farms.find((item) => item.id === farmId);
  if (!farm) {
    throw new ApiError(404, 'Farm not found');
  }

  const soilBase = farm.soilType.toLowerCase().includes('loam') ? 82 : 72;
  const landAdjustment = farm.landSize > 15 ? 4 : 0;
  const score = Math.min(96, soilBase + landAdjustment);

  return {
    farmId,
    score,
    fertilizer: score >= 84 ? 'Balanced NPK with micronutrient support' : 'Nitrogen-led fertilizer with compost blend',
    irrigationWindow: score >= 84 ? 'Every 3 days during early morning' : 'Every 2 days with moisture checks',
    suggestedCrops: score >= 84 ? ['Wheat', 'Onion', 'Maize'] : ['Tomato', 'Millet', 'Pulses']
  };
};

export const getAnalytics = (farms = store.farms) => {
  const seasons = farms.flatMap((farm) => farm.historicalPerformance || []);
  const totalYield = seasons.reduce((sum, item) => sum + Number(item.yieldTons || 0), 0);
  const totalProfit = seasons.reduce((sum, item) => sum + Number(item.profit || 0), 0);

  return {
    totalYield,
    totalProfit,
    yieldTrend: seasons.map((item) => ({ month: item.season, yield: Number(item.yieldTons || 0) })),
    profitTrend: seasons.map((item) => ({ month: item.season, profit: Number(item.profit || 0) })),
    weatherImpact: [
      { factor: 'Heat', impact: 34 },
      { factor: 'Humidity', impact: 28 },
      { factor: 'Rainfall', impact: 38 }
    ]
  };
};

export const getLiveMapData = async (user) => {
  const farms = getFarmsForUser(user);
  const enriched = await Promise.all(
    farms.map(async (farm) => {
      const weather = await getWeatherSummary(farm.location.lat, farm.location.lng, farm.name);
      return {
        ...farm,
        weather,
        health: deriveCropHealth(weather).toLowerCase()
      };
    })
  );

  return enriched;
};
