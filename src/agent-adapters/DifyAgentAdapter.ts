import { BaseAgentAdapter } from './BaseAgentAdapter';
import { AgentExecuteInput, AgentExecuteResult } from '../types';

export class DifyAgentAdapter extends BaseAgentAdapter {
  async execute(input: AgentExecuteInput): Promise<AgentExecuteResult> {
    try {
      const { inputs, stream = false, user = 'default_user', timeout = 60000 } = input;
      const { endpoint, apiKey } = this.config;
      const isWorkflow = this.config.extra?.isWorkflow || false;

      const url = isWorkflow 
        ? `${endpoint}/v1/workflows/run` 
        : `${endpoint}/v1/chat-messages`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs,
          response_mode: stream ? 'streaming' : 'blocking',
          user,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: `Dify调用失败: ${error.message || response.statusText}`,
          raw: error,
        };
      }

      if (stream) {
        return { success: true, data: response.body, raw: response };
      }

      const result = await response.json();
      return {
        success: true,
        data: isWorkflow ? result.data?.outputs : result.answer,
        raw: result,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `Dify执行异常: ${error.message}`,
        raw: error,
      };
    }
  }

  async ping(): Promise<{ success: boolean; message?: string }> {
    try {
      const { endpoint, apiKey } = this.config;
      const response = await fetch(`${endpoint}/v1/info`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });
      return { 
        success: response.ok, 
        message: response.ok ? 'Dify服务正常' : `Dify服务异常: ${response.statusText}` 
      };
    } catch (error: any) {
      return { 
        success: false, 
        message: `Dify心跳检查失败: ${error.message}` 
      };
    }
  }
}