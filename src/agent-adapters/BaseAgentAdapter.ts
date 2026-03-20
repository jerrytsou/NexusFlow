import { AgentAdapterConfig, AgentExecuteInput, AgentExecuteResult } from '../types';

export abstract class BaseAgentAdapter {
  protected config: AgentAdapterConfig;

  constructor(config: AgentAdapterConfig) {
    this.config = config;
  }

  abstract execute(input: AgentExecuteInput): Promise<AgentExecuteResult>;

  async ping(): Promise<{ success: boolean; message?: string }> {
    return { success: true, message: '默认健康检查通过' };
  }

  async getStatus(taskId: string): Promise<AgentExecuteResult> {
    return { success: true, data: { status: 'idle' } };
  }

  async abort(taskId: string): Promise<boolean> {
    return true;
  }

  getConfig(): AgentAdapterConfig {
    return this.config;
  }
}