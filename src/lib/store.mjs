export function createStore() {
  return {
    sequence: 1,
    tenants: [],
    users: [],
    records: [],
    usageEvents: []
  };
}

export function nextId(store, prefix) {
  const value = `${prefix}_${String(store.sequence).padStart(4, "0")}`;
  store.sequence += 1;
  return value;
}
