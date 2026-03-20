import { Skill, SkillExecuteResult, ExecutionContextManager, Agent } from '../types';
import { useSkillStore } from '../store/useSkillStore';
import { AgentExecutor } from '../agent-adapters/AgentExecutor';

export class SkillExecutor {
  async execute(
    skillId: string,
    inputs: Record<string, any>,
    contextManager: ExecutionContextManager
  ): Promise<SkillExecuteResult> {
    try {
      const skill = useSkillStore.getState().getInstalledSkillById(skillId);
      if (!skill) {
        throw new Error(`技能包 ${skillId} 未安装或不存在`);
      }

      const requiredParams = Object.entries(skill.inputSchema.properties)
        .filter(([_, config]) => config.required)
        .map(([key]) => key);
      
      for (const param of requiredParams) {
        if (inputs[param] === undefined) {
          throw new Error(`技能包 ${skill.name} 缺少必填参数: ${param}`);
        }
      }

      const interpolatedSteps = skill.steps.map(step => contextManager.interpolate(step));
      const interpolatedInputs = contextManager.deepInterpolate(inputs);

      const prompt = `
# 技能执行任务
技能名称：${skill.name}
技能描述：${skill.description}
技能版本：${skill.version}

## 入参
${JSON.stringify(interpolatedInputs, null, 2)}

## 执行步骤
请严格按以下步骤执行，不能跳过任何步骤：
${interpolatedSteps.map((step, index) => `${index + 1}. ${step}`).join('\n')}

## 输出要求
请严格按JSON格式输出，只能输出以下结构，不能有其他内容：
{
  "success": true,
  "data": {},
  "error": null
}
      `;

      const executeAgent: Agent = {
        id: `skill-executor-${skillId}`,
        name: `${skill.name}执行器`,
        type: 'advisor',
        status: 'idle',
        config: {
          timeout: 120,
          priority: 'high',
          params: {},
          adapterConfig: skill.bindModel || {
            id: 'default-skill-executor',
            name: '默认技能执行模型',
            type: 'openai',
            endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
            apiKey: 'your-api-key',
            extra: { model: 'qwen-max' }
          },
          heartbeat: { enabled: false, interval: 5000, retry: 3, maxOffline: 5 }
        },
        description: skill.description,
      };

      const result = await AgentExecutor.execute(executeAgent, {
        inputs: { prompt },
        stream: false,
        timeout: 120000,
      });

      if (!result.success) {
        throw new Error(`技能执行失败: ${result.error}`);
      }

      const executeResult = JSON.parse(result.data);
      return executeResult;
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export const skillExecutor = new SkillExecutor();