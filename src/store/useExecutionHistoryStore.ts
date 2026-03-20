import { create } from 'zustand';
import { ExecutionRecord } from '../types';
import { storage, EXECUTION_HISTORY_KEY } from '../utils/storage';

interface HistoryStore {
  records: ExecutionRecord[];
  addRecord: (r: Omit<ExecutionRecord, 'id' | 'traceId' | 'startTime'>) => string;
  updateRecord: (id: string, data: Partial<ExecutionRecord>) => void;
  deleteRecord: (id: string) => void;
  clearHistory: () => void;
  getRecordsByTaskId: (taskId: string) => ExecutionRecord[];
  loadHistory: () => void;
  saveHistory: () => void;
}

export const useExecutionHistoryStore = create<HistoryStore>((set, get) => ({
  records: [],

  addRecord: (r) => {
    const id = 'exec_' + Date.now();
    const rec: ExecutionRecord = {
      id,
      traceId: 'trace_' + Date.now(),
      startTime: Date.now(),
      nodeResults: {},
      ...r,
    };
    set((s) => ({ records: [rec, ...s.records] }));
    get().saveHistory();
    return id;
  },

  updateRecord: (id, data) =>
    set((s) => ({
      records: s.records.map((r) => (r.id === id ? { ...r, ...data } : r)),
    })),

  deleteRecord: (id) =>
    set((s) => ({ records: s.records.filter((r) => r.id !== id) })),

  clearHistory: () => set({ records: [] }),

  getRecordsByTaskId: (taskId) => get().records.filter((r) => r.taskId === taskId),

  loadHistory: () => {
    const saved = storage.get<ExecutionRecord[]>(EXECUTION_HISTORY_KEY);
    if (saved) set({ records: saved });
  },

  saveHistory: () => storage.set(EXECUTION_HISTORY_KEY, get().records.slice(0, 100)),
}));