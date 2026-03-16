// 智能体状态类型
export type AgentStatus = 'idle' | 'thinking' | 'executing' | 'waiting';

// 智能体角色类型
export type AgentRole = 'researcher' | 'developer' | 'auditor' | 'assistant';

// 智能体基础类型
export interface Agent {
  id: string;
  name: string;
  role: AgentRole;
  status: AgentStatus;
  description: string;
}

// 画布节点类型（扩展 React Flow 节点）
export interface CustomNodeData {
  agent: Agent;
}