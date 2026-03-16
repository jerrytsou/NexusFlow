import React from 'react';
import { Layout, Typography, Tag } from 'antd';
import AgentRoster from '../components/AgentRoster';
import Canvas from '../components/Canvas';
import Monitor from '../components/Monitor';

const { Header, Content } = Layout;
const { Text } = Typography;

const Home: React.FC = () => {
  return (
    <Layout style={{ height: '100vh', width: '100vw', overflow: 'hidden', backgroundColor: '#0f1117' }}>
      {/* 顶部导航栏 */}
      <Header style={{ 
        height: 48, 
        lineHeight: '48px', // 修复 Ant Design Header 默认行高
        backgroundColor: '#161821', 
        borderBottom: '1px solid #374151', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        padding: '0 16px',
        flexShrink: 0, // 防止头部被压缩
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ 
            width: 32, 
            height: 32, 
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', 
            borderRadius: 8, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            fontWeight: 'bold',
            color: 'white'
          }}>
            N
          </div>
          <Text strong style={{ fontSize: 18, background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            NexusFlow
          </Text>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Text type="secondary" style={{ fontSize: 14 }}>
            Token 消耗: <Text style={{ color: '#3b82f6', fontFamily: 'monospace' }}>12,458</Text> / 今日
          </Text>
          <div style={{ 
            width: 32, 
            height: 32, 
            backgroundColor: '#374151', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            fontSize: 14
          }}>
            U
          </div>
        </div>
      </Header>

      {/* 主体三栏布局：核心修复在这里 */}
      <Layout style={{ 
        flex: 1, 
        flexDirection: 'row', // 强制横向排列
        overflow: 'hidden', // 防止整体滚动
        minHeight: 0, // 关键：解决 Flex 子元素溢出问题
      }}>
        {/* 左侧：智能体花名册 */}
        <div style={{ 
          width: 280, 
          flexShrink: 0, // 固定宽度，不被压缩
          height: '100%', 
          overflow: 'hidden',
          borderRight: '1px solid #374151',
        }}>
          <AgentRoster />
        </div>

        {/* 中间：动态协作画布 */}
        <Content style={{ 
          flex: 1, // 占据剩余空间
          height: '100%', 
          overflow: 'hidden', // 关键：禁止中间区域单独滚动
          position: 'relative',
          backgroundColor: '#0f1117',
        }}>
          {/* 画布顶部任务栏 */}
          <div style={{
            height: 48,
            backgroundColor: 'rgba(22, 24, 33, 0.95)',
            borderBottom: '1px solid #374151',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 14, color: '#e5e7eb' }}>当前任务：</Text>
              <Text style={{ fontSize: 14, color: '#3b82f6', fontWeight: 500 }}>竞品XX新品V2.0发布应对策略分析</Text>
              <Tag color="warning" style={{ marginLeft: 8 }}>执行中</Tag>
            </div>
          </div>

          {/* 画布区域：核心修复，确保填满剩余空间 */}
          <div style={{ 
            height: '100%', 
            width: '100%',
            paddingTop: 48, // 避开顶部任务栏
            boxSizing: 'border-box', // 关键：确保 padding 不撑大高度
          }}>
            <Canvas />
          </div>
        </Content>

        {/* 右侧：监控面板 */}
        <div style={{ 
          width: 300, 
          flexShrink: 0, // 固定宽度，不被压缩
          height: '100%', 
          overflow: 'hidden',
          borderLeft: '1px solid #374151',
        }}>
          <Monitor />
        </div>
      </Layout>
    </Layout>
  );
};

export default Home;