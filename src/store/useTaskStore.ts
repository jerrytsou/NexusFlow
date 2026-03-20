import { create } from 'zustand';
import { Task } from '../types';
import { storage, TASK_STORAGE_KEY } from '../utils/storage';

const defaultTasks: Task[] = [
  {
    id: 'task_default',
    name: '默认任务',
    desc: '自动创建的示例任务',
    status: 'draft',
    createTime: new Date().toISOString(),
    agentGraph: { nodes: [], edges: [] },
  },
];

interface TaskStore {
  tasks: Task[];
  currentTask: Task | null;
  addTask: (task: Omit<Task, 'id' | 'createTime'>) => Task;
  updateTask: (id: string, data: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  setCurrentTask: (t: Task | null) => void;
  loadTasks: () => void;
  saveTasks: () => void;
  getTaskById: (id: string) => Task | undefined;
  saveGraphToTask: (taskId: string, nodes: any[], edges: any[]) => void;
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: defaultTasks,
  currentTask: defaultTasks[0],

  addTask: (task) => {
    const newTask: Task = {
      id: 'task_' + Date.now(),
      createTime: new Date().toISOString(),
      ...task,
      agentGraph: { nodes: [], edges: [] },
    };
    set((s) => ({ tasks: [...s.tasks, newTask], currentTask: newTask }));
    get().saveTasks();
    return newTask;
  },

  updateTask: (id, data) =>
    set((s) => {
      const tasks = s.tasks.map((t) => (t.id === id ? { ...t, ...data } : t));
      const current = s.currentTask?.id === id ? { ...s.currentTask, ...data } : s.currentTask;
      return { tasks, currentTask: current };
    }),

  deleteTask: (id) =>
    set((s) => {
      const tasks = s.tasks.filter((t) => t.id !== id);
      return { tasks, currentTask: tasks[0] || null };
    }),

  setCurrentTask: (currentTask) => set({ currentTask }),
  getTaskById: (id) => get().tasks.find((t) => t.id === id),

  loadTasks: () => {
    const saved = storage.get<Task[]>(TASK_STORAGE_KEY);
    if (saved && saved.length) set({ tasks: saved, currentTask: saved[0] });
  },

  saveTasks: () => storage.set(TASK_STORAGE_KEY, get().tasks),

  saveGraphToTask: (taskId, nodes, edges) => {
    const task = get().getTaskById(taskId);
    if (task) {
      get().updateTask(taskId, {
        agentGraph: { nodes, edges }
      });
      get().saveTasks();
    }
  },
}));