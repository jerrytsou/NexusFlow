import { BaseAgentAdapter } from './BaseAgentAdapter';
import { AgentExecuteInput, AgentExecuteResult } from '../types';

export class OpenAICompatAdapter extends BaseAgentAdapter {
  async execute(input: AgentExecuteInput): Promise<AgentExecuteResult> {
    try {
      const { inputs, stream = false, timeout = 60000 } = input;
      const { endpoint, apiKey } = this.config;
      const model = this.config.extra?.model || 'gpt-3.5-turbo';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(`${endpoint}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: inputs.messages || [{ role: 'user', content: inputs.prompt || JSON.stringify(inputs) }],
          stream,
          temperature: this.config.extra?.temperature || 0.7,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: `模型调用失败: ${error.error?.message || response.statusText}`,
          raw: error,
        };
      }

      if (stream) {
        return { success: true, data: response.body, raw: response };
      }

      const result = await response.json();
      return {
        success: true,
        data: result.choices[0].message.content,
        raw: result,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `模型执行异常: ${error.message}`,
        raw: error,
      };
    }
  }

  async ping(): Promise<{ success: boolean; message?: string }> {
    try {
      const { endpoint, apiKey } = this.config;
      const isOllama = this.config.type === 'ollama';
      let pingUrl = isOllama ? `${endpoint}/api/tags` : `${endpoint}/v1/models`;

      const response = await fetch(pingUrl, {
        method: 'GET',
        headers: apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {},
      });

      return { 
        success: response.ok, 
        message: response.ok 
          ? `${isOllama ? 'Ollama' : 'OpenAI兼容服务'}正常` 
          : `${isOllama ? 'Ollama' : 'OpenAI兼容服务'}异常: ${response.statusText}` 
      };
    } catch (error: any) {
      return { 
        success: false, 
        message: `${this.config.type === 'ollama' ? 'Ollama' : 'OpenAI兼容服务'}心跳检查失败: ${error.message}` 
      };
    }
  }
}