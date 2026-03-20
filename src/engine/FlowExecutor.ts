import { useTaskStore } from '../store/useTaskStore';
import { useAgentStore } from '../store/useAgentStore';
import { useExecutionHistoryStore } from '../store/useExecutionHistoryStore';
import { executeAgent } from '../utils/api';
import { FlowExecutionResult, ExecutionContext, NodeExecutionResult } from '../types';

export let currentExecutor: any = null;

export class FlowExecutor {
  private taskId: string;
  private nodes: any[];
  private edges: any[];
  private execId: string;
  private abort: AbortController;
  private executing = false;
  private context: ExecutionContext;

  constructor(taskId: string, nodes: any[], edges: any[]) {
    this.taskId = taskId;
    this.nodes = nodes;
    this.edges = edges;
    this.abort = new AbortController();
    this.context = {
      variables: {
        totalNodes: nodes.length,
        executedNodes: 0,
      },
      taskId,
      traceId: 'trace_' + Date.now(),
      startTime: Date.now(),
    };

    const task = useTaskStore.getState().currentTask;
    this.execId = useExecutionHistoryStore.getState().addRecord({
      taskId,
      taskName: task?.name || '未知任务',
      status: 'running',
      contextSnapshot: this.context,
    });
  }

  async run(): Promise<FlowExecutionResult> {
    if (this.executing) return { 
      success: false, 
      context: this.context, 
      nodeResults: {}, 
      error: '流程已在执行中' 
    };
    
    this.executing = true;
    const hist = useExecutionHistoryStore.getState();
    const agentStore = useAgentStore.getState();

    try {
      // 找到开始节点
      const startNode = this.nodes.find((n: any) => n.data?.type === 'start' || n.type === 'start');
      if (!startNode) throw new Error('未找到开始节点，请检查流程图');

      // 执行流程
      await this.execNode(startNode.id);

      // 更新执行状态
      this.context.variables.executedNodes = Object.keys(this.context.variables).filter(k => k.startsWith('node_')).length;
      hist.updateRecord(this.execId, { 
        status: 'success', 
        endTime: Date.now(),
        contextSnapshot: this.context 
      });
      
      return { 
        success: true, 
        context: this.context, 
        nodeResults: hist.getState().records.find(r => r.id === this.execId)?.nodeResults || {} 
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      hist.updateRecord(this.execId, {
        status: 'failed',
        endTime: Date.now(),
        error: errorMsg,
        contextSnapshot: this.context
      });
      
      return { 
        success: false, 
        context: this.context, 
        nodeResults: hist.getState().records.find(r => r.id === this.execId)?.nodeResults || {}, 
        error: errorMsg 
      };
    } finally {
      this.executing = false;
      currentExecutor = null;
    }
  }

  private async execNode(nodeId: string) {
    if (this.abort.signal.aborted) throw new Error('流程已终止');

    const node = this.nodes.find((n: any) => n.id === nodeId);
    if (!node) return;

    // 记录节点开始执行时间
    const nodeStartTime = Date.now();
    const hist = useExecutionHistoryStore.getState();
    
    try {
      let nodeResult: NodeExecutionResult = {
        nodeId,
        success: false,
        startTime: nodeStartTime,
        endTime: Date.now(),
      };

      // 如果是智能体节点，执行智能体逻辑
      if (node.data?.type === 'agent' && node.data.agent) {
        const agent = node.data.agent;
        useAgentStore.getState().updateAgent(agent.id, { status: 'executing' });
        
        // 执行智能体
        const res = await executeAgent(
          agent,
          { 
            prompt: agent.config.params.prompt,
            context: this.context.variables
          },
          this.abort.signal
        );

        // 更新智能体状态
        useAgentStore.getState().updateAgent(agent.id, { 
          status: res.success ? 'success' : 'failed' 
        });

        // 记录节点执行结果
        nodeResult = {
          nodeId,
          success: res.success,
          output: res.data,
          error: res.error,
          startTime: nodeStartTime,
          endTime: Date.now(),
        };

        // 保存节点输出到上下文
        this.context.variables[`node_${nodeId}_output`] = res.data;
        this.context.executedNodes = (this.context.executedNodes || 0) + 1;
      } else if (node.data?.type === 'start' || node.data?.type === 'end') {
        // 开始/结束节点直接标记为成功
        nodeResult = {
          nodeId,
          success: true,
          startTime: nodeStartTime,
          endTime: Date.now(),
        };
      }

      // 更新执行记录
      const currentRecord = hist.getState().records.find(r => r.id === this.execId);
      if (currentRecord) {
        const newNodeResults = {
          ...currentRecord.nodeResults,
          [nodeId]: nodeResult
        };
        
        hist.updateRecord(this.execId, {
          nodeResults: newNodeResults,
          contextSnapshot: this.context
        });
      }

      // 执行下一个节点
      const nextEdges = this.edges.filter((e: any) => e.source === nodeId);
      for (const edge of nextEdges) {
        await this.execNode(edge.target);
      }

    } catch (err) {
      const errorMsg = (err as Error).message;
      const nodeResult: NodeExecutionResult = {
        nodeId,
        success: false,
        error: errorMsg,
        startTime: nodeStartTime,
        endTime: Date.now(),
      };

      // 更新失败记录
      const currentRecord = hist.getState().records.find(r => r.id === this.execId);
      if (currentRecord) {
        const newNodeResults = {
          ...currentRecord.nodeResults,
          [nodeId]: nodeResult
        };
        
        hist.updateRecord(this.execId, {
          nodeResults: newNodeResults,
          error: errorMsg
        });
      }

      throw err;
    }
  }

  stop() {
    this.abort.abort();
    useExecutionHistoryStore.getState().updateRecord(this.execId, { 
      status: 'aborted', 
      endTime: Date.now(),
      error: '用户手动终止流程' 
    });
    this.executing = false;
    currentExecutor = null;
  }
}

export async function startFlow() {
  const task = useTaskStore.getState().currentTask;
  const nodes = useAgentStore.getState().nodes;
  const edges = useAgentStore.getState().edges;
  
  if (!task) {
    return { success: false, context: {} as any, nodeResults: {}, error: '请先选择任务' };
  }
  
  if (nodes.length === 0) {
    return { success: false, context: {} as any, nodeResults: {}, error: '流程图为空，请先添加节点' };
  }
  
  if (currentExecutor) currentExecutor.stop();
  
  currentExecutor = new FlowExecutor(task.id, nodes, edges);
  return currentExecutor.run();
}

export function stopFlow() {
  if (currentExecutor) currentExecutor.stop();
}