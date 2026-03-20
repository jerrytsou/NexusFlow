import { Agent, AgentExecuteResult, FlowGeneratePrompt, GeneratedFlow } from '../types';

// AI接口执行
export async function executeAgent(
  agent: Agent,
  inputs: any,
  signal: AbortSignal
): Promise<AgentExecuteResult> {
  const conf = agent.config.adapterConfig;

  try {
    if (conf.type === 'openai') {
      const res = await fetch(conf.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${conf.apiKey}`,
        },
        body: JSON.stringify({
          model: conf.extra?.model || 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: inputs.prompt || '你是智能助手' },
            { role: 'user', content: JSON.stringify(inputs) },
          ],
          temperature: conf.extra?.temperature || 0.7,
          max_tokens: conf.extra?.maxTokens || 1024,
        }),
        signal,
      });

      if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
      const json = await res.json();
      return { success: true, data: json.choices[0].message.content, raw: json };
    }

    if (conf.type === 'dashscope') {
      const res = await fetch(conf.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${conf.apiKey}`,
        },
        body: JSON.stringify({
          model: conf.extra?.model || 'qwen-turbo',
          input: { messages: [{ role: 'user', content: inputs.prompt + ' ' + JSON.stringify(inputs) }] },
          parameters: {
            temperature: conf.extra?.temperature || 0.7,
            max_tokens: conf.extra?.maxTokens || 1024,
          },
        }),
        signal,
      });

      if (!res.ok) throw new Error(`Dashscope error: ${res.status}`);
      const json = await res.json();
      return { success: true, data: json.output.text, raw: json };
    }

    return { success: false, error: '不支持的模型类型' };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

// 新增：自然语言生成流程图
export async function generateFlowFromPrompt(
  prompt: FlowGeneratePrompt,
  agentMap: Record<string, Agent>,
  signal: AbortSignal
): Promise<GeneratedFlow> {
  // 使用第一个配置好的智能体来生成流程
  const firstAgent = Object.values(agentMap)[0];
  if (!firstAgent) {
    throw new Error('请先配置至少一个智能体');
  }

  const conf = firstAgent.config.adapterConfig;
  const agentNames = prompt.agentIds.map(id => agentMap[id]?.name || id);

  const systemPrompt = `
    你是流程图生成专家，需要根据用户的自然语言描述，生成智能体协作流程图。
    规则：
    1. 必须使用指定的智能体：${agentNames.join(', ')} (ID: ${prompt.agentIds.join(', ')})
    2. 生成的流程包含start节点、智能体节点、end节点
    3. 节点ID格式：start_${Date.now()}, agent_${prompt.agentIds.join('_')}, end_${Date.now()}
    4. 连线必须符合逻辑，从start开始，到end结束
    5. 返回格式必须是JSON，包含nodes、edges、explanation字段
    6. nodes数组中每个节点包含id、type、position、data字段
    7. edges数组中每个连线包含id、source、target字段
    8. position坐标从x:100,y:100开始，依次递增
  `;

  const userPrompt = `
    请根据以下描述生成流程图：${prompt.description}
    可用智能体ID：${prompt.agentIds.join(', ')}
    请返回JSON格式，不要包含其他文字。
  `;

  try {
    let responseText = '';
    
    if (conf.type === 'openai') {
      const res = await fetch(conf.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${conf.apiKey}`,
        },
        body: JSON.stringify({
          model: conf.extra?.model || 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 2048,
        }),
        signal,
      });

      if (!res.ok) throw new Error(`API请求失败: ${res.status}`);
      const json = await res.json();
      responseText = json.choices[0].message.content;
    } else if (conf.type === 'dashscope') {
      const res = await fetch(conf.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${conf.apiKey}`,
        },
        body: JSON.stringify({
          model: conf.extra?.model || 'qwen-turbo',
          input: { 
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ] 
          },
          parameters: {
            temperature: 0.7,
            max_tokens: 2048,
          },
        }),
        signal,
      });

      if (!res.ok) throw new Error(`API请求失败: ${res.status}`);
      const json = await res.json();
      responseText = json.output.text;
    }

    // 解析生成的JSON
    const generated = JSON.parse(responseText) as GeneratedFlow;
    return generated;
  } catch (err) {
    // 降级方案：生成简单的默认流程 - 修复 id 未定义错误
    const nodes = [
      {
        id: `start_${Date.now()}`,
        type: 'start',
        position: { x: 100, y: 100 },
        data: { label: '开始', type: 'start' },
      },
      ...prompt.agentIds.map((agentId, index) => ({
        id: `agent_${agentId}`,
        type: 'agent',
        position: { x: 100 + (index + 1) * 200, y: 100 },
        data: { label: agentMap[agentId]?.name || `智能体${agentId}`, agent: agentMap[agentId], type: 'agent' },
      })),
      {
        id: `end_${Date.now()}`,
        type: 'end',
        position: { x: 100 + (prompt.agentIds.length + 1) * 200, y: 100 },
        data: { label: '结束', type: 'end' },
      },
    ];

    const edges = [];
    let prevNodeId = nodes[0].id;
    for (let i = 1; i < nodes.length; i++) {
      edges.push({
        id: `edge_${prevNodeId}_${nodes[i].id}`,
        source: prevNodeId,
        target: nodes[i].id,
      });
      prevNodeId = nodes[i].id;
    }

    return {
      nodes,
      edges,
      explanation: `根据描述生成了简单的线性流程：开始 → ${prompt.agentIds.map(agentId => agentMap[agentId]?.name || agentId).join(' → ')} → 结束`,
    };
  }
}