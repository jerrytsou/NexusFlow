import { BaseAgentAdapter } from './BaseAgentAdapter';
import { AgentExecuteInput, AgentExecuteResult } from '../types';

export class OpenClawAgentAdapter extends BaseAgentAdapter {
  async execute(input: AgentExecuteInput): Promise<AgentExecuteResult> {
    try {
      const { inputs, stream = false, timeout = 60000 } = input;
      const { endpoint, apiKey } = this.config;
      const useOpenAICompat = this.config.extra?.useOpenAICompat || false;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      let response: Response;
      if (useOpenAICompat) {
        response = await fetch(`${endpoint}/v1/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: this.config.extra?.model || 'default',
            messages: [{ role: 'user', content: inputs.prompt || JSON.stringify(inputs) }],
            stream,
          }),
          signal: controller.signal,
        });
      } else {
        response = await fetch(`${endpoint}/api/v1/tasks/run`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            skill: this.config.extra?.skillName,
            params: inputs,
          }),
          signal: controller.signal,
        });
      }

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: `OpenClaw调用失败: ${error.msg || error.message || response.statusText}`,
          raw: error,
        };
      }

      if (stream) {
        return { success: true, data: response.body, raw: response };
      }

      const result = await response.json();
      return {
        success: result.code === 200 || result.success,
        data: result.data || result,
        raw: result,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `OpenClaw执行异常: ${error.message}`,
        raw: error,
      };
    }
  }

  async ping(): Promise<{ success: boolean; message?: string }> {
    try {
      const { endpoint } = this.config;
      const response = await fetch(`${endpoint}/health`, { method: 'GET' });
      return { 
        success: response.ok, 
        message: response.ok ? 'OpenClaw服务正常' : `OpenClaw服务异常: ${response.statusText}` 
      };
    } catch (error: any) {
      return { 
        success: false, 
        message: `OpenClaw心跳检查失败: ${error.message}` 
      };
    }
  }
}