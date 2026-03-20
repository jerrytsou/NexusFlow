import { Node, Edge } from 'reactflow';

export interface AgentAdapterConfig {
  id: string;
  name: string;
  type: 'openai' | 'dashscope' | 'ollama';
  endpoint: string;
  apiKey: string;
  extra?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
  };
}

export interface Agent {
  id: string;
  name: string;
  type: 'worker' | 'advisor' | 'supervisor';
  status: 'idle' | 'executing' | 'success' | 'failed';
  description: string;
  config: {
    timeout: number;
    priority: 'low' | 'medium' | 'high';
    params: Record<string, any>;
    adapterConfig: AgentAdapterConfig;
    heartbeat: {
      enabled: boolean;
      interval: number;
      retry: number;
      maxOffline: number;
    };
  };
}

export interface Task {
  id: string;
  name: string;
  desc: string;
  status: 'draft' | 'running' | 'completed' | 'failed';
  createTime: string;
  agentGraph?: {
    nodes: Node<AgentNodeData>[];
    edges: Edge[];
  };
}

export interface AgentNodeData {
  label?: string;
  agent?: Agent;
  type?: 'start' | 'end' | 'agent';
}

export interface ExecutionRecord {
  id: string;
  taskId: string;
  taskName: string;
  traceId: string;
  startTime: number;
  endTime?: number;
  status: 'running' | 'success' | 'failed' | 'aborted';
  nodeResults: Record<string, NodeExecutionResult>;
  contextSnapshot?: ExecutionContext;
  error?: string;
}

export interface NodeExecutionResult {
  nodeId: string;
  success: boolean;
  output?: any;
  error?: string;
  startTime: number;
  endTime: number;
}

export interface ExecutionContext {
  variables: Record<string, any>;
  taskId: string;
  traceId: string;
  startTime: number;
  currentNodeId?: string;
  longTermMemory?: Record<string, any>;
  decisionHistory?: Array<{
    nodeId: string;
    decision: string;
    timestamp: number;
  }>;
}

export interface AgentExecuteInput {
  inputs: Record<string, any>;
}

export interface AgentExecuteResult {
  success: boolean;
  data?: any;
  error?: string;
  raw?: any;
}

export interface FlowExecutionResult {
  success: boolean;
  context: ExecutionContext;
  nodeResults: Record<string, NodeExecutionResult>;
  error?: string;
}

// 新增：自然语言生成流程相关类型
export interface FlowGeneratePrompt {
  description: string;
  agentIds: string[];
}

export interface GeneratedFlow {
  nodes: Node<AgentNodeData>[];
  edges: Edge[];
  explanation: string;
}