import { Agent, AgentStatus } from '../types';
import { AgentExecutor } from './AgentExecutor';
import { useAgentStore } from '../store/useAgentStore';

export class HeartbeatManager {
  private timers = new Map<string, NodeJS.Timeout>();
  private offlineCount = new Map<string, number>();
  private static instance: HeartbeatManager;

  start(agent: Agent): void {
    const { id } = agent;
    const { heartbeat } = agent.config;

    if (!heartbeat?.enabled) return;
    if (this.timers.has(id)) return;

    if (!this.offlineCount.has(id)) {
      this.offlineCount.set(id, 0);
    }

    const timer = setInterval(async () => {
      await this.checkHealth(agent);
    }, heartbeat.interval || 5000);

    this.timers.set(id, timer);
    console.log(`[心跳管理器] 已启动智能体 ${agent.name} 的心跳检查`);
  }

  stop(agentId: string): void {
    const timer = this.timers.get(agentId);
    if (timer) {
      clearInterval(timer);
      this.timers.delete(agentId);
      this.offlineCount.delete(agentId);
      console.log(`[心跳管理器] 已停止智能体 ${agentId} 的心跳检查`);
    }
  }

  startAll(agents: Agent[]): void {
    agents.forEach(agent => this.start(agent));
  }

  stopAll(): void {
    this.timers.forEach((timer, id) => {
      clearInterval(timer);
      console.log(`[心跳管理器] 已停止智能体 ${id} 的心跳检查`);
    });
    this.timers.clear();
    this.offlineCount.clear();
  }

  private async checkHealth(agent: Agent): Promise<void> {
    const { id } = agent;
    const { heartbeat } = agent.config;
    const updateAgentStatus = useAgentStore.getState().updateAgentStatus;
    const maxOffline = heartbeat.maxOffline || 5;

    try {
      const adapter = AgentExecutor.getAdapter(agent);
      if (!adapter) {
        this.incrementOfflineCount(id, updateAgentStatus, maxOffline);
        return;
      }

      const pingResult = await adapter.ping();
      if (pingResult.success) {
        this.offlineCount.set(id, 0);
        if (['waiting', 'offline'].includes(agent.status)) {
          updateAgentStatus(id, 'idle');
        }
      } else {
        this.incrementOfflineCount(id, updateAgentStatus, maxOffline);
        console.warn(`[心跳管理器] 智能体 ${agent.name} 心跳检查失败: ${pingResult.message}`);
      }
    } catch (error: any) {
      this.incrementOfflineCount(id, updateAgentStatus, maxOffline);
      console.error(`[心跳管理器] 智能体 ${agent.name} 心跳检查异常: ${error.message}`);
    }
  }

  private incrementOfflineCount(
    agentId: string,
    updateStatus: (id: string, status: AgentStatus) => void,
    maxOffline: number
  ): void {
    const currentCount = this.offlineCount.get(agentId) || 0;
    const newCount = currentCount + 1;

    this.offlineCount.set(agentId, newCount);

    if (newCount >= maxOffline) {
      updateStatus(agentId, 'offline');
    } else {
      updateStatus(agentId, 'waiting');
    }
  }

  static getInstance(): HeartbeatManager {
    if (!this.instance) {
      this.instance = new HeartbeatManager();
    }
    return this.instance;
  }
}

export const heartbeatManager = HeartbeatManager.getInstance();