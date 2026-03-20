import { Node, Edge } from 'reactflow';
import { AgentNodeData, Agent } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { AgentExecutor } from '../agent-adapters/AgentExecutor';

export class FlowGenerator {
  private nodeTypeMap = {
    '开始': 'input',
    '结束': 'output',
    '智能体': 'customAgent',
    '条件判断': 'condition',
    '循环': 'loop',
    '决策': 'agent_decision',
  };

  async generateFlow(
    userDemand: string,
    availableAgents: Agent[]
  ): Promise<{ nodes: Node<AgentNodeData>[], edges: Edge[] }> {
    try {
      const agentListText = availableAgents.map(agent => 
        `- 智能体ID: ${agent.id}, 名称: ${agent.name}, 类型: ${agent.type}, 描述: ${agent.description}`
      ).join('\n');

      const prompt = `
# 任务：根据用户需求生成AI智能体协作流程
## 用户需求
${userDemand}

## 可用智能体列表
${agentListText}

## 输出要求
请严格按JSON格式输出，只能输出以下结构，不能有其他内容，确保JSON可被正常解析：
{
  "nodes": [
    {
      "id": "节点唯一ID",
      "type": "节点类型，只能是以下值：${Object.keys(this.nodeTypeMap).map(k => this.nodeTypeMap[k]).join(', ')}",
      "label": "节点名称",
      "agentId": "如果是智能体节点，填写对应的智能体ID，其他节点不填",
      "position": { "x": 数字, "y": 数字 },
      "config": {}
    }
  ],
  "edges": [
    {
      "id": "连线唯一ID，格式e-源节点ID-目标节点ID",
      "source": "源节点ID",
      "target": "目标节点ID",
      "animated": 布尔值,
      "label": "连线标签，条件分支必填，其他节点可选"
    }
  ]
}

## 生成规则
1.  必须以「开始」节点开头，以「结束」节点结尾
2.  节点position按从左到右、从上到下排列，x轴间隔200，y轴统一200
3.  必须使用用户提供的可用智能体，不能凭空生成智能体
4.  连线必须正确对应节点的依赖关系，不能有循环依赖
      `;

      const generateAgent: Agent = {
        id: 'flow-generator',
        name: '流程生成Agent',
        type: 'advisor',
        status: 'idle',
        config: {
          timeout: 120,
          priority: 'high',
          params: {},
          adapterConfig: availableAgents[0]?.config.adapterConfig || {
            id: 'default-generator',
            name: '默认生成模型',
            type: 'openai',
            endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
            apiKey: 'your-api-key',
            extra: { model: 'qwen-max' }
          },
          heartbeat: { enabled: false, interval: 5000, retry: 3, maxOffline: 5 }
        },
        description: '自然语言生成流程Agent'
      };

      const result = await AgentExecutor.execute(generateAgent, {
        inputs: { prompt },
        stream: false,
        timeout: 120000,
      });

      if (!result.success) {
        throw new Error(`流程生成失败: ${result.error}`);
      }

      const flowData = JSON.parse(result.data);
      
      const nodes: Node<AgentNodeData>[] = flowData.nodes.map((node: any) => {
        const agent = availableAgents.find(a => a.id === node.agentId);
        return {
          id: node.id || uuidv4(),
          type: node.type,
          data: {
            label: node.label,
            agent: agent,
            conditionConfig: node.config?.conditionConfig,
            loopConfig: node.config?.loopConfig,
            decisionConfig: node.config?.decisionConfig,
          } as AgentNodeData,
          position: node.position || { x: 100, y: 200 },
        };
      });

      const edges: Edge[] = flowData.edges.map((edge: any) => ({
        id: edge.id || `e-${edge.source}-${edge.target}`,
        source: edge.source,
        target: edge.target,
        animated: edge.animated || true,
        label: edge.label,
        style: { stroke: '#3b82f6', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', color: '#3b82f6' },
      }));

      return { nodes, edges };
    } catch (error: any) {
      console.error('流程生成失败:', error);
      throw new Error(`流程生成失败: ${error.message}`);
    }
  }
}

export const flowGenerator = new FlowGenerator();