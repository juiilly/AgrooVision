import { ApiError } from '../utils/api-error.js';
import { env } from '../config/env.js';

const MARKET_RESOURCE_ID = env.marketResourceId;
const MARKET_API_KEY = env.marketApiKey;
const DEFAULT_LIMIT = 10;
const CACHE_TTL_MS = 15 * 60 * 1000;

const COMMODITIES = [
  { crop: 'wheat', commodity: 'Wheat', label: 'Wheat', unit: 'Rs/quintal' },
  { crop: 'rice', commodity: 'Rice', label: 'Rice', unit: 'Rs/quintal' },
  { crop: 'maize', commodity: 'Maize', label: 'Maize', unit: 'Rs/quintal' },
  { crop: 'cotton', commodity: 'Cotton', label: 'Cotton', unit: 'Rs/quintal' },
  { crop: 'onion', commodity: 'Onion', label: 'Onion', unit: 'Rs/quintal' },
  { crop: 'potato', commodity: 'Potato', label: 'Potato', unit: 'Rs/quintal' },
  { crop: 'soyabean', commodity: 'Soyabean', label: 'Soyabean', unit: 'Rs/quintal' }
];

let marketCache = null;
let marketCacheAt = 0;
const commodityCache = new Map();

const round = (value, precision = 2) => Number(Number(value || 0).toFixed(precision));

const parseArrivalDate = (value) => {
  if (!value || typeof value !== 'string') {
    return null;
  }

  const [day, month, year] = value.split('/').map(Number);
  if (!day || !month || !year) {
    return null;
  }

  return new Date(Date.UTC(year, month - 1, day));
};

const toIsoDate = (value) => {
  const parsed = parseArrivalDate(value);
  return parsed ? parsed.toISOString().slice(0, 10) : null;
};

const buildUrl = (commodity, offset = 0) => {
  const params = new URLSearchParams({
    'api-key': MARKET_API_KEY,
    format: 'json',
    limit: String(DEFAULT_LIMIT),
    offset: String(offset),
    'filters[commodity]': commodity
  });

  return `${env.marketApiUrl}/${MARKET_RESOURCE_ID}?${params.toString()}`;
};

const fetchCommodityPage = async (commodity, offset = 0) => {
  const response = await fetch(buildUrl(commodity, offset), {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AgroVision/1.0'
    }
  });

  if (!response.ok) {
    throw new ApiError(502, `Unable to fetch live mandi prices for ${commodity}`);
  }

  const payload = await response.json();
  if (payload.status !== 'ok') {
    throw new ApiError(502, payload.message || `Invalid mandi response for ${commodity}`);
  }

  return payload.records || [];
};

const fetchCommodityRecords = async (commodity) => {
  const pages = [0, DEFAULT_LIMIT];
  const collected = [];

  for (const offset of pages) {
    try {
      const pageRecords = await fetchCommodityPage(commodity, offset);
      collected.push(...pageRecords);

      if (pageRecords.length < DEFAULT_LIMIT) {
        break;
      }
    } catch (error) {
      if (!collected.length) {
        throw error;
      }
      break;
    }
  }

  const deduped = new Map();
  for (const record of collected) {
    const key = [record.state, record.district, record.market, record.commodity, record.variety, record.grade, record.arrival_date].join('|');
    deduped.set(key, record);
  }

  return [...deduped.values()]
    .map((record) => ({
      state: record.state,
      district: record.district,
      market: record.market,
      commodity: record.commodity,
      variety: record.variety,
      grade: record.grade,
      arrivalDate: record.arrival_date,
      arrivalDateIso: toIsoDate(record.arrival_date),
      minPrice: round(record.min_price),
      maxPrice: round(record.max_price),
      modalPrice: round(record.modal_price)
    }))
    .filter((record) => record.arrivalDateIso && Number.isFinite(record.modalPrice));
};

const buildTrendHistory = (records) => {
  const grouped = new Map();

  for (const record of records) {
    const entry = grouped.get(record.arrivalDateIso) || { total: 0, count: 0 };
    entry.total += Number(record.modalPrice || 0);
    entry.count += 1;
    grouped.set(record.arrivalDateIso, entry);
  }

  return [...grouped.entries()]
    .map(([date, stats]) => ({
      date,
      price: round(stats.total / Math.max(stats.count, 1))
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

const buildRecommendation = ({ currentPrice, previousPrice, bestMarketPrice, marketCount }) => {
  const momentum = previousPrice ? round(((currentPrice - previousPrice) / previousPrice) * 100) : 0;
  const bestMarketPremium = currentPrice ? round(((bestMarketPrice - currentPrice) / currentPrice) * 100) : 0;

  if (bestMarketPremium >= 8) {
    return 'Price dispersion is wide across mandis. Route stock to the strongest market before selling.';
  }

  if (momentum >= 2) {
    return 'Average mandi prices are improving. Consider staggered selling over the next trading window.';
  }

  if (momentum <= -2) {
    return 'Recent mandi averages are softer. Hold only if storage quality and cash flow allow it.';
  }

  if (marketCount < 4) {
    return 'Market depth is thin right now. Check nearby mandis again before committing the full lot.';
  }

  return 'Prices are relatively steady across mandis. Sell based on logistics cost and storage pressure.';
};

const cacheMarket = (overview) => {
  marketCache = overview;
  marketCacheAt = Date.now();
  return overview;
};

const cachedMarketIfFresh = () => {
  if (!marketCache) {
    return null;
  }
  return Date.now() - marketCacheAt <= CACHE_TTL_MS ? marketCache : null;
};

const cacheCommoditySummary = (summary) => {
  commodityCache.set(summary.crop, { summary, cachedAt: Date.now() });
  return summary;
};

const cachedCommodityIfFresh = (crop) => {
  const cached = commodityCache.get(crop);
  if (!cached) {
    return null;
  }
  return Date.now() - cached.cachedAt <= CACHE_TTL_MS ? cached.summary : null;
};

const sortCommodities = (items) => {
  const order = new Map(COMMODITIES.map((item, index) => [item.crop, index]));
  return [...items].sort((left, right) => (order.get(left.crop) ?? 999) - (order.get(right.crop) ?? 999));
};

const createOverview = ({ commodities, stale = false, warning = '' }) => {
  const ordered = sortCommodities(commodities);
  const freshestDate = ordered
    .map((item) => item.sourceDate)
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a))[0];

  return {
    source: 'data-gov-in-agmarknet',
    sourceLabel: 'data.gov.in AGMARKNET mandi prices',
    currency: 'INR',
    priceUnit: 'Rs/quintal',
    lastUpdated: new Date().toISOString(),
    freshestDate,
    stale,
    warning,
    commodities: ordered,
    forecast: ordered.map((item) => ({
      crop: item.crop,
      currentPrice: item.currentPrice,
      delta: item.delta,
      recommendation: item.recommendation,
      projectedPrice: item.projectedPrice,
      unit: item.unit,
      currency: item.currency,
      sourceDate: item.sourceDate,
      bestMarket: item.bestMarket.name
    })),
    trendHistory: ordered[0]?.trendHistory || []
  };
};

const buildCommoditySummary = async ({ crop, commodity, label, unit }) => {
  try {
    const records = await fetchCommodityRecords(commodity);
    if (!records.length) {
      return cachedCommodityIfFresh(crop);
    }

    const trendHistory = buildTrendHistory(records);
    const sortedByDate = [...records].sort((left, right) => {
      if (left.arrivalDateIso === right.arrivalDateIso) {
        return right.modalPrice - left.modalPrice;
      }
      return right.arrivalDateIso.localeCompare(left.arrivalDateIso);
    });

    const latestDate = sortedByDate[0].arrivalDateIso;
    const latestRecords = sortedByDate.filter((record) => record.arrivalDateIso === latestDate);
    const currentPrice = round(latestRecords.reduce((sum, item) => sum + item.modalPrice, 0) / latestRecords.length);
    const previousPrice = trendHistory.length > 1 ? trendHistory.at(-2).price : currentPrice;
    const bestMarket = [...latestRecords].sort((left, right) => right.modalPrice - left.modalPrice)[0];
    const lowestMarket = [...latestRecords].sort((left, right) => left.modalPrice - right.modalPrice)[0];
    const delta = round(currentPrice - previousPrice);
    const pctDelta = previousPrice ? round((delta / previousPrice) * 100) : 0;
    const projectedPrice = trendHistory.length > 1 ? round(currentPrice + delta * 0.5) : currentPrice;

    return cacheCommoditySummary({
      crop,
      commodity,
      label,
      currency: 'INR',
      unit,
      currentPrice,
      previousPrice,
      delta,
      pctDelta,
      projectedPrice,
      sourceDate: latestDate,
      sourceDateLabel: latestRecords[0].arrivalDate,
      recommendation: buildRecommendation({
        currentPrice,
        previousPrice,
        bestMarketPrice: bestMarket.modalPrice,
        marketCount: latestRecords.length
      }),
      marketCount: latestRecords.length,
      bestMarket: {
        name: bestMarket.market,
        district: bestMarket.district,
        state: bestMarket.state,
        modalPrice: bestMarket.modalPrice,
        variety: bestMarket.variety,
        grade: bestMarket.grade
      },
      lowestMarket: {
        name: lowestMarket.market,
        district: lowestMarket.district,
        state: lowestMarket.state,
        modalPrice: lowestMarket.modalPrice,
        variety: lowestMarket.variety,
        grade: lowestMarket.grade
      },
      topMarkets: latestRecords
        .sort((left, right) => right.modalPrice - left.modalPrice)
        .slice(0, 5)
        .map((record) => ({
          market: record.market,
          district: record.district,
          state: record.state,
          modalPrice: record.modalPrice,
          minPrice: record.minPrice,
          maxPrice: record.maxPrice,
          variety: record.variety,
          grade: record.grade,
          arrivalDate: record.arrivalDate
        })),
      trendHistory,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    return cachedCommodityIfFresh(crop);
  }
};

export const getMarketOverview = async () => {
  const liveCommodities = [];

  for (const commodity of COMMODITIES) {
    const summary = await buildCommoditySummary(commodity);
    if (summary) {
      liveCommodities.push(summary);
    }
  }

  const freshCache = cachedMarketIfFresh();
  const cachedCommodities = freshCache?.commodities || [];
  const mergedByCrop = new Map(cachedCommodities.map((item) => [item.crop, item]));
  for (const item of liveCommodities) {
    mergedByCrop.set(item.crop, item);
  }

  const mergedCommodities = sortCommodities(
    COMMODITIES.map((item) => mergedByCrop.get(item.crop)).filter(Boolean)
  );

  if (!mergedCommodities.length) {
    if (freshCache) {
      return {
        ...freshCache,
        stale: true,
        warning: 'Using the last successful mandi snapshot because the live provider did not return usable data.'
      };
    }
    throw new ApiError(502, 'Unable to fetch live India mandi prices from the configured provider');
  }

  const isPartialLiveUpdate = liveCommodities.length < COMMODITIES.length;
  const usedCachedCommodities = mergedCommodities.length > liveCommodities.length;
  const overview = createOverview({
    commodities: mergedCommodities,
    stale: isPartialLiveUpdate || usedCachedCommodities,
    warning: isPartialLiveUpdate || usedCachedCommodities
      ? 'Some mandi commodities are temporarily using the last successful snapshot while the live provider refreshes.'
      : ''
  });

  if (liveCommodities.length === COMMODITIES.length || mergedCommodities.length >= (freshCache?.commodities?.length || 0)) {
    return cacheMarket(overview);
  }

  return overview;
};
