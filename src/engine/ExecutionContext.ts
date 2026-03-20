import { ExecutionContext } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class ExecutionContextManager {
  private context: ExecutionContext;
  private loopStack: Array<{
    loopId: string;
    iteration: number;
    variables: Record<string, any>;
  }> = [];

  constructor(taskId: string, initialVariables: Record<string, any> = {}, longTermMemory: Record<string, any> = {}) {
    this.context = {
      taskId,
      traceId: uuidv4(),
      startTime: Date.now(),
      variables: initialVariables,
      longTermMemory,
      decisionHistory: [],
    };
  }

  getContext(): ExecutionContext {
    return { ...this.context };
  }

  setCurrentNode(nodeId: string): void {
    this.context.currentNodeId = nodeId;
  }

  setVariable(key: string, value: any): void {
    if (this.loopStack.length > 0) {
      this.loopStack[this.loopStack.length - 1].variables[key] = value;
    }
    this.context.variables[key] = value;
  }

  getVariable(key: string): any {
    for (let i = this.loopStack.length - 1; i >= 0; i--) {
      if (key in this.loopStack[i].variables) {
        return this.loopStack[i].variables[key];
      }
    }
    return this.context.variables[key];
  }

  setVariables(variables: Record<string, any>): void {
    this.context.variables = { ...this.context.variables, ...variables };
  }

  // ========== 新增：长期记忆管理 ==========
  setLongTermMemory(key: string, value: any): void {
    if (!this.context.longTermMemory) {
      this.context.longTermMemory = {};
    }
    this.context.longTermMemory[key] = value;
  }

  getLongTermMemory(key: string): any {
    return this.context.longTermMemory?.[key];
  }

  // ========== 新增：决策历史管理 ==========
  addDecisionHistory(nodeId: string, decision: string, action: string): void {
    if (!this.context.decisionHistory) {
      this.context.decisionHistory = [];
    }
    this.context.decisionHistory.push({
      nodeId,
      decision,
      action,
      timestamp: Date.now(),
    });
  }

  interpolate(template: string): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      const value = this.getVariable(key);
      return value !== undefined ? String(value) : `{{${key}}}`;
    });
  }

  deepInterpolate<T>(data: T): T {
    if (typeof data === 'string') {
      return this.interpolate(data) as T;
    }
    if (Array.isArray(data)) {
      return data.map(item => this.deepInterpolate(item)) as T;
    }
    if (data && typeof data === 'object') {
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(data)) {
        result[key] = this.deepInterpolate(value);
      }
      return result as T;
    }
    return data;
  }

  enterLoop(loopId: string): void {
    this.loopStack.push({
      loopId,
      iteration: 0,
      variables: {},
    });
  }

  exitLoop(): void {
    this.loopStack.pop();
  }

  getCurrentLoop(): typeof this.loopStack[0] | undefined {
    return this.loopStack[this.loopStack.length - 1];
  }

  incrementIteration(): number {
    const currentLoop = this.getCurrentLoop();
    if (currentLoop) {
      currentLoop.iteration++;
      return currentLoop.iteration;
    }
    return 0;
  }

  evaluateCondition(condition: string): boolean {
    try {
      const interpolated = this.interpolate(condition);
      if (interpolated.includes('==')) {
        const [left, right] = interpolated.split('==').map(s => s.trim());
        return left === right;
      }
      if (interpolated.includes('!=')) {
        const [left, right] = interpolated.split('!=').map(s => s.trim());
        return left !== right;
      }
      if (interpolated.includes('>')) {
        const [left, right] = interpolated.split('>').map(s => s.trim());
        return Number(left) > Number(right);
      }
      if (interpolated.includes('<')) {
        const [left, right] = interpolated.split('<').map(s => s.trim());
        return Number(left) < Number(right);
      }
      return interpolated === 'true';
    } catch (error) {
      console.error('条件评估失败:', error);
      return false;
    }
  }
}