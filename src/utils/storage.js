const PREFIX = 'cgos_';

export const storage = {
  get(key) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) {
      console.warn('Storage full:', e);
    }
  },
  remove(key) {
    localStorage.removeItem(PREFIX + key);
  },
};

export const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
