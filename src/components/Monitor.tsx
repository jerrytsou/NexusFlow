import React from 'react';
import { Card, Typography, Progress, List, Tag } from 'antd';
import { PauseCircleOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

const mockMemories = [
  { id: '1', agent: '爬虫专家', time: '10:23', content: '已抓取竞品官网12个新功能页面', type: 'info' },
  { id: '2', agent: '系统', time: '10:22', content: '任务启动：竞品XX新品分析', type: 'system' },
  { id: '3', agent: '历史记忆', time: '-', content: '上次竞品分析采用了相同配置', type: 'history' },
];

const Monitor: React.FC = () => {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', borderLeft: '1px solid #374151' }}>
      {/* 全局暂停按钮 */}
      <div style={{ padding: 16, borderBottom: '1px solid #374151' }}>
        <button
          style={{
            width: '100%',
            padding: '10px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.2)',
            border: '1px solid rgba(239, 68, 68, 0.5)',
            borderRadius: 8,
            color: '#ef4444',
            cursor: 'pointer',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <PauseCircleOutlined />
          全局暂停接管
        </button>
      </div>

      {/* 共享记忆流 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderBottom: '1px solid #374151' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #374151' }}>
          <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>团队共享记忆</Text>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          <List
            dataSource={mockMemories}
            renderItem={(item) => (
              <List.Item style={{ padding: 12, backgroundColor: '#1e2030', borderRadius: 8, marginBottom: 8 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ fontSize: 12, color: item.type === 'system' ? '#3b82f6' : item.type === 'history' ? '#6b7280' : '#3b82f6' }}>
                      {item.agent} · {item.time}
                    </Text>
                  </div>
                  <Text style={{ fontSize: 13, color: item.type === 'history' ? '#9ca3af' : '#e5e7eb' }}>
                    {item.content}
                  </Text>
                </div>
              </List.Item>
            )}
          />
        </div>
      </div>

      {/* 资源监控 */}
      <div style={{ padding: 16 }}>
        <Text type="secondary" style={{ fontSize: 12, fontWeight: 600, marginBottom: 16, display: 'block' }}>资源监控</Text>
        
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Token 消耗速率</Text>
            <Text style={{ fontSize: 12, color: '#3b82f6', fontFamily: 'monospace' }}>45/s</Text>
          </div>
          <Progress percent={33} showInfo={false} strokeColor="#3b82f6" railColor="#1e2030" size="small" />
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>API 延迟</Text>
            <Text style={{ fontSize: 12, color: '#22c55e', fontFamily: 'monospace' }}>120ms</Text>
          </div>
          <Progress percent={25} showInfo={false} strokeColor="#22c55e" railColor="#1e2030" size="small" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>本地 Daemon</Text>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#22c55e', marginRight: 8 }}></span>
            <Text style={{ fontSize: 12, color: '#22c55e' }}>运行中</Text>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>内存占用</Text>
          <Text style={{ fontSize: 12, color: '#e5e7eb', fontFamily: 'monospace' }}>2.4GB / 8GB</Text>
        </div>
      </div>
    </div>
  );
};

export default Monitor;