import { Node, Edge } from 'reactflow';
import { AgentNodeData, ExecutionNode, ExecutionNodeType } from '../types';

export class DAGParser {
  private nodes: Node<AgentNodeData>[];
  private edges: Edge[];

  constructor(nodes: Node<AgentNodeData>[], edges: Edge[]) {
    this.nodes = nodes;
    this.edges = edges;
  }

  parse(): ExecutionNode[] {
    const nodeMap = new Map<string, Node<AgentNodeData>>();
    this.nodes.forEach(node => nodeMap.set(node.id, node));

    const inEdgesMap = new Map<string, string[]>();
    this.edges.forEach(edge => {
      const targetId = edge.target;
      if (!inEdgesMap.has(targetId)) {
        inEdgesMap.set(targetId, []);
      }
      inEdgesMap.get(targetId)!.push(edge.source);
    });

    const executionNodes: ExecutionNode[] = [];
    this.nodes.forEach(node => {
      let nodeType: ExecutionNodeType = 'agent';
      if (node.type === 'input') nodeType = 'start';
      else if (node.type === 'output') nodeType = 'end';
      else if (node.data?.type === 'condition') nodeType = 'condition';
      else if (node.data?.type === 'loop') nodeType = 'loop';
      else if (node.data?.type === 'agent_decision') nodeType = 'agent_decision';

      executionNodes.push({
        id: node.id,
        agent: node.data.agent,
        type: nodeType,
        dependencies: inEdgesMap.get(node.id) || [],
        position: node.position,
        conditionConfig: node.data?.conditionConfig,
        loopConfig: node.data?.loopConfig,
        decisionConfig: node.data?.decisionConfig,
      });
    });

    return this.topologicalSort(executionNodes);
  }

  private topologicalSort(nodes: ExecutionNode[]): ExecutionNode[] {
    const result: ExecutionNode[] = [];
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    nodes.forEach(node => {
      inDegree.set(node.id, node.dependencies.length);
      node.dependencies.forEach(depId => {
        if (!adjacency.has(depId)) {
          adjacency.set(depId, []);
        }
        adjacency.get(depId)!.push(node.id);
      });
    });

    const queue: ExecutionNode[] = nodes.filter(node => inDegree.get(node.id) === 0);

    while (queue.length > 0) {
      const current = queue.shift()!;
      result.push(current);

      const neighbors = adjacency.get(current.id) || [];
      neighbors.forEach(neighborId => {
        const newDegree = (inDegree.get(neighborId) || 0) - 1;
        inDegree.set(neighborId, newDegree);
        if (newDegree === 0) {
          const neighborNode = nodes.find(n => n.id === neighborId);
          if (neighborNode) queue.push(neighborNode);
        }
      });
    }

    if (result.length !== nodes.length) {
      throw new Error('流程存在循环依赖，无法执行');
    }

    return result;
  }

  getParallelBatches(nodes: ExecutionNode[]): ExecutionNode[][] {
    const batches: ExecutionNode[][] = [];
    const executed = new Set<string>();
    const remaining = [...nodes];

    while (remaining.length > 0) {
      const batch: ExecutionNode[] = [];
      for (let i = remaining.length - 1; i >= 0; i--) {
        const node = remaining[i];
        const allDepsExecuted = node.dependencies.every(dep => executed.has(dep));
        if (allDepsExecuted) {
          batch.push(node);
          remaining.splice(i, 1);
        }
      }

      if (batch.length > 0) {
        batches.push(batch);
        batch.forEach(node => executed.add(node.id));
      } else {
        throw new Error('无法确定执行顺序，存在未解决的依赖');
      }
    }

    return batches;
  }

  // ========== 新增：混合DAG执行批次 ==========
  getHybridExecutionBatches(nodes: ExecutionNode[]): ExecutionNode[][] {
    const batches: ExecutionNode[][] = [];
    const executed = new Set<string>();
    const remaining = [...nodes];
    const dynamicNodeIds = nodes.filter(n => n.type === 'agent_decision').map(n => n.id);

    while (remaining.length > 0) {
      const batch: ExecutionNode[] = [];
      for (let i = remaining.length - 1; i >= 0; i--) {
        const node = remaining[i];
        if (dynamicNodeIds.includes(node.id)) {
          if (batch.length === 0 && node.dependencies.every(dep => executed.has(dep))) {
            batch.push(node);
            remaining.splice(i, 1);
            break;
          }
          continue;
        }
        const allDepsExecuted = node.dependencies.every(dep => executed.has(dep));
        if (allDepsExecuted) {
          batch.push(node);
          remaining.splice(i, 1);
        }
      }

      if (batch.length > 0) {
        batches.push(batch);
        batch.forEach(node => executed.add(node.id));
      } else {
        throw new Error('无法确定执行顺序，存在未解决的依赖或循环');
      }
    }

    return batches;
  }

  getConditionNextNode(
    conditionNode: ExecutionNode,
    contextManager: any
  ): string | null {
    if (conditionNode.type !== 'condition' || !conditionNode.conditionConfig) {
      return null;
    }

    const { conditions, defaultBranch } = conditionNode.conditionConfig;

    for (const condition of conditions) {
      const variableValue = contextManager.getVariable(condition.variable);
      const interpolatedValue = contextManager.interpolate(condition.value);
      
      let isMatch = false;
      switch (condition.operator) {
        case '==':
          isMatch = String(variableValue) === interpolatedValue;
          break;
        case '!=':
          isMatch = String(variableValue) !== interpolatedValue;
          break;
        case '>':
          isMatch = Number(variableValue) > Number(interpolatedValue);
          break;
        case '<':
          isMatch = Number(variableValue) < Number(interpolatedValue);
          break;
        case '>=':
          isMatch = Number(variableValue) >= Number(interpolatedValue);
          break;
        case '<=':
          isMatch = Number(variableValue) <= Number(interpolatedValue);
          break;
        case 'contains':
          isMatch = String(variableValue).includes(interpolatedValue);
          break;
        case 'startsWith':
          isMatch = String(variableValue).startsWith(interpolatedValue);
          break;
        case 'endsWith':
          isMatch = String(variableValue).endsWith(interpolatedValue);
          break;
      }

      if (isMatch) {
        return condition.targetNodeId;
      }
    }

    return defaultBranch;
  }

  // ========== 新增：获取决策节点分支 ==========
  getDecisionNodeBranches(decisionNode: ExecutionNode): string[] {
    if (decisionNode.type !== 'agent_decision' || !decisionNode.decisionConfig) {
      return [];
    }
    return decisionNode.decisionConfig.allowedNodeIds;
  }
}