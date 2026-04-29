import { db } from '../utils/database.js';

export const store = {
  get users() {
    return db.getState().users;
  },
  get farms() {
    return db.getState().farms;
  },
  get shipments() {
    return db.getState().shipments;
  },
  get inventory() {
    return db.getState().inventory;
  },
  get alerts() {
    return db.getState().alerts;
  },
  get sessions() {
    return db.getState().sessions;
  }
};
