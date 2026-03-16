import React from 'react';
import { List, Typography, Tag, Space } from 'antd';
import { UserOutlined, RobotOutlined } from '@ant-design/icons';
import { Agent, AgentStatus } from '../types';

const { Text } = Typography;

// 状态指示灯样式
const StatusDot: React.FC<{ status: AgentStatus }> = ({ status }) => {
  const colorMap: Record<AgentStatus, string> = {
    idle: '#22c55e',
    thinking: '#eab308',
    executing: '#ef4444',
    waiting: '#6b7280',
  };

  return (
    <span
      style={{
        width: 10,
        height: 10,
        borderRadius: '50%',
        backgroundColor: colorMap[status],
        display: 'inline-block',
        marginRight: 8,
        boxShadow: status !== 'waiting' ? `0 0 8px ${colorMap[status]}` : 'none',
        animation: status === 'thinking' ? 'pulse 1.5s infinite' : 'none',
      }}
    />
  );
};

// 模拟数据
const mockAgents: Agent[] = [
  { id: '1', name: '爬虫专家', role: 'researcher', status: 'executing', description: '正在抓取竞品数据...' },
  { id: '2', name: '数据分析师', role: 'researcher', status: 'idle', description: '等待数据输入' },
  { id: '3', name: '战略顾问', role: 'developer', status: 'idle', description: '空闲' },
  { id: '4', name: '合规审查', role: 'auditor', status: 'waiting', description: '等待人工节点' },
  { id: '5', name: '排版助手', role: 'assistant', status: 'idle', description: '空闲' },
];

const AgentRoster: React.FC = () => {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', borderRight: '1px solid #374151' }}>
      <div style={{ padding: 16, borderBottom: '1px solid #374151' }}>
        <Space orientation="vertical" style={{ width: '100%' }}>
          <button
            style={{
              width: '100%',
              padding: '8px 16px',
              backgroundColor: '#3b82f6',
              border: 'none',
              borderRadius: 8,
              color: 'white',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            + 启动协同任务
          </button>
          <button
            style={{
              width: '100%',
              padding: '8px 16px',
              backgroundColor: '#1e2030',
              border: '1px solid #374151',
              borderRadius: 8,
              color: '#e5e7eb',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            + 新建智能体
          </button>
        </Space>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        <Text type="secondary" style={{ fontSize: 12, fontWeight: 600, marginBottom: 12, display: 'block' }}>
          智能体花名册
        </Text>
        <List
          itemLayout="horizontal"
          dataSource={mockAgents}
          renderItem={(agent) => (
            <List.Item
              style={{
                padding: 12,
                backgroundColor: '#1e2030',
                borderRadius: 8,
                marginBottom: 8,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#2a2d3e')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#1e2030')}
            >
              <List.Item.Meta
                avatar={<RobotOutlined style={{ fontSize: 24, color: '#3b82f6' }} />}
                title={
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <StatusDot status={agent.status} />
                    <Text strong style={{ color: '#e5e7eb' }}>{agent.name}</Text>
                  </div>
                }
                description={<Text type="secondary" style={{ fontSize: 12, marginLeft: 18 }}>{agent.description}</Text>}
              />
            </List.Item>
          )}
        />
      </div>
    </div>
  );
};

export default AgentRoster;