import { getAnalytics, getFarmsForUser, getLiveMapData, getSoilHealthForFarm, createFarm, updateFarm, deleteFarm } from '../services/farm.service.js';

export const listFarms = (req, res) => {
  res.json({ farms: getFarmsForUser(req.user) });
};

export const addFarm = (req, res, next) => {
  try {
    const farm = createFarm(req.user, req.body);
    res.status(201).json({ farm });
  } catch (error) {
    next(error);
  }
};

export const patchFarm = (req, res, next) => {
  try {
    const farm = updateFarm(req.user, req.params.farmId, req.body);
    res.json({ farm });
  } catch (error) {
    next(error);
  }
};

export const removeFarm = (req, res, next) => {
  try {
    deleteFarm(req.user, req.params.farmId);
    res.json({ message: 'Farm removed successfully' });
  } catch (error) {
    next(error);
  }
};

export const getSoilHealth = (req, res, next) => {
  try {
    res.json(getSoilHealthForFarm(req.params.farmId));
  } catch (error) {
    next(error);
  }
};

export const getFarmAnalytics = (req, res) => {
  res.json(getAnalytics(getFarmsForUser(req.user)));
};

export const getMapData = async (req, res, next) => {
  try {
    const farms = await getLiveMapData(req.user);
    res.json({ farms });
  } catch (error) {
    next(error);
  }
};
