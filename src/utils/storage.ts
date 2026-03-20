export const AGENT_STORAGE_KEY = 'nexusflow_agents';
export const TASK_STORAGE_KEY = 'nexusflow_tasks';
export const EXECUTION_HISTORY_KEY = 'nexusflow_exec_history';
export const SKILL_STORAGE_KEY = 'nexusflow_skills';

export const storage = {
  get: <T>(key: string): T | null => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },

  set: (key: string, value: any): void => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error('storage.set error', err);
    }
  },

  remove: (key: string) => localStorage.removeItem(key),
  clear: () => localStorage.clear(),
};