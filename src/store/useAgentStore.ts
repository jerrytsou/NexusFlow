import { create } from 'zustand';
import { Node, Edge } from 'reactflow';
import { Agent, AgentNodeData } from '../types';
import { storage, AGENT_STORAGE_KEY } from '../utils/storage';

const defaultAgents: Agent[] = [
  {
    id: 'agent_default',
    name: '默认智能体',
    type: 'worker',
    status: 'idle',
    description: '基础智能体，可执行通用任务',
    config: {
      timeout: 30,
      priority: 'medium',
      params: { prompt: '你是一个高效的智能助手，能够完成各种任务' },
      adapterConfig: {
        id: 'conf_default',
        name: 'OpenAI',
        type: 'openai',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: '',
        extra: { model: 'gpt-3.5-turbo', temperature: 0.7 },
      },
      heartbeat: { enabled: true, interval: 5000, retry: 3, maxOffline: 5 },
    },
  },
];

interface AgentStore {
  agents: Agent[];
  selectedAgentId: string | null;
  nodes: Node<AgentNodeData>[];
  edges: Edge[];
  addAgent: (agent: Omit<Agent, 'id'>) => Agent;
  updateAgent: (id: string, data: Partial<Agent>) => void;
  deleteAgent: (id: string) => void;
  setSelectedAgentId: (id: string | null) => void;
  setNodes: (nodes: Node<AgentNodeData>[]) => void;
  setEdges: (edges: Edge[]) => void;
  getAgentById: (id: string) => Agent | undefined;
  loadAgents: () => void;
  saveAgents: () => void;
  addAgentToCanvas: (agent: Agent) => void;
  clearCanvas: () => void;
  updateCanvas: (nodes: Node<AgentNodeData>[], edges: Edge[]) => void;
}

export const useAgentStore = create<AgentStore>((set, get) => ({
  agents: defaultAgents,
  selectedAgentId: null,
  nodes: [],
  edges: [],

  addAgent: (data) => {
    const agent: Agent = { id: 'agent_' + Date.now(), status: 'idle', ...data };
    set((s) => ({ agents: [...s.agents, agent] }));
    get().saveAgents();
    return agent;
  },

  updateAgent: (id, data) =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === id ? { ...a, ...data } : a)),
    })),

  deleteAgent: (id) =>
    set((s) => ({
      agents: s.agents.filter((a) => a.id !== id),
      nodes: s.nodes.filter((n) => n.data.agent?.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
    })),

  setSelectedAgentId: (selectedAgentId) => set({ selectedAgentId }),
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  getAgentById: (id) => get().agents.find((a) => a.id === id),

  loadAgents: () => {
    const saved = storage.get<Agent[]>(AGENT_STORAGE_KEY);
    if (saved && saved.length) set({ agents: saved });
  },

  saveAgents: () => storage.set(AGENT_STORAGE_KEY, get().agents),

  addAgentToCanvas: (agent) =>
    set((s) => ({
      nodes: [
        ...s.nodes,
        {
          id: agent.id,
          type: 'agent',
          position: { x: 200 + s.nodes.length * 100, y: 200 },
          data: { label: agent.name, agent, type: 'agent' },
        },
      ],
    })),

  clearCanvas: () => set({ nodes: [], edges: [] }),
  
  updateCanvas: (nodes, edges) => set({ nodes, edges }),
}));