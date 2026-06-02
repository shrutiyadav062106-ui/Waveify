// Safe localStorage access wrapper to prevent exceptions from blocking browser security
export const safeStorage = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn(`Storage access blocked/restricted for key "${key}":`, e);
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn(`Storage setItem blocked/restricted for key "${key}":`, e);
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn(`Storage removeItem blocked/restricted for key "${key}":`, e);
    }
  }
};
