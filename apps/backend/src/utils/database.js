import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { alerts, farms, inventory, shipments, users } from '../data/seed.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const databasePath = path.resolve(currentDir, '../data/database.json');

const defaultState = {
  users,
  farms,
  shipments,
  inventory,
  alerts,
  sessions: []
};

const reviveState = (state) => ({
  ...state,
  users: state.users || [],
  farms: state.farms || [],
  shipments: state.shipments || [],
  inventory: state.inventory || [],
  alerts: state.alerts || [],
  sessions: state.sessions || []
});

const ensureDatabase = () => {
  if (!fs.existsSync(databasePath)) {
    fs.writeFileSync(databasePath, JSON.stringify(defaultState, null, 2));
    return structuredClone(defaultState);
  }

  const raw = fs.readFileSync(databasePath, 'utf8');
  const parsed = JSON.parse(raw);

  if (!parsed.users?.length) {
    fs.writeFileSync(databasePath, JSON.stringify(defaultState, null, 2));
    return structuredClone(defaultState);
  }

  return reviveState(parsed);
};

let state = ensureDatabase();

export const db = {
  getState: () => state,
  save: () => fs.writeFileSync(databasePath, JSON.stringify(state, null, 2)),
  resetWithSeed: () => {
    state = structuredClone(defaultState);
    db.save();
  },
  push: (collection, item) => {
    state[collection].push(item);
    db.save();
    return item;
  },
  replace: (collection, updater) => {
    state[collection] = updater([...state[collection]]);
    db.save();
    return state[collection];
  }
};
