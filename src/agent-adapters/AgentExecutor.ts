import { BaseAgentAdapter } from './BaseAgentAdapter';
import { DifyAgentAdapter } from './DifyAgentAdapter';
import { OpenClawAgentAdapter } from './OpenClawAgentAdapter';
import { OpenAICompatAdapter } from './OpenAICompatAdapter';
import { AgentAdapterConfig, AgentExecuteInput, AgentExecuteResult, Agent } from '../types';
import { useAgentStore } from '../store/useAgentStore';

class AdapterFactory {
  private static adapterMap: Record<string, new (config: AgentAdapterConfig) => BaseAgentAdapter> = {
    dify: DifyAgentAdapter,
    openclaw: OpenClawAgentAdapter,
    openai: OpenAICompatAdapter,
    ollama: OpenAICompatAdapter,
  };

  static register(type: string, adapterClass: new (config: AgentAdapterConfig) => BaseAgentAdapter) {
    this.adapterMap[type] = adapterClass;
  }

  static create(config: AgentAdapterConfig): BaseAgentAdapter {
    const AdapterClass = this.adapterMap[config.type];
    if (!AdapterClass) {
      throw new Error(`不支持的适配器类型: ${config.type}`);
    }
    return new AdapterClass(config);
  }
}

export class AgentExecutor {
  private static instanceCache: Map<string, BaseAgentAdapter> = new Map();

  static getAdapter(agent: Agent): BaseAgentAdapter | null {
    const { adapterConfig } = agent.config;
    if (!adapterConfig) return null;

    let adapter = this.instanceCache.get(adapterConfig.id);
    if (!adapter) {
      try {
        adapter = AdapterFactory.create(adapterConfig);
        this.instanceCache.set(adapterConfig.id, adapter);
      } catch (error) {
        console.error('创建适配器失败:', error);
        return null;
      }
    }
    return adapter;
  }

  static async execute(agent: Agent, input: AgentExecuteInput): Promise<AgentExecuteResult> {
    const updateAgentStatus = useAgentStore.getState().updateAgentStatus;
    const { adapterConfig } = agent.config;

    if (!adapterConfig) {
      updateAgentStatus(agent.id, 'failed');
      return { success: false, error: '智能体未配置适配器' };
    }

    try {
      updateAgentStatus(agent.id, 'executing');

      const adapter = this.getAdapter(agent);
      if (!adapter) {
        updateAgentStatus(agent.id, 'failed');
        return { success: false, error: `适配器创建失败: ${adapterConfig.type}` };
      }

      const result = await adapter.execute({
        ...input,
        timeout: input.timeout || agent.config.timeout * 1000,
      });

      updateAgentStatus(agent.id, result.success ? 'success' : 'failed');
      
      return result;
    } catch (error: any) {
      updateAgentStatus(agent.id, 'failed');
      return {
        success: false,
        error: `执行异常: ${error.message}`,
        raw: error,
      };
    }
  }

  static registerAdapter(type: string, adapterClass: new (config: AgentAdapterConfig) => BaseAgentAdapter) {
    AdapterFactory.register(type, adapterClass);
  }

  static clearCache() {
    this.instanceCache.clear();
  }
}