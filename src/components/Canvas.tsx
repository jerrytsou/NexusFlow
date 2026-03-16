import React, { useCallback, useRef } from 'react';
import ReactFlow, {
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  Handle,
  Position,
  MarkerType,
  Node,
  Edge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Agent, CustomNodeData } from '../types';
import { RobotOutlined } from '@ant-design/icons';

// 自定义智能体节点
const CustomAgentNode: React.FC<{ data: CustomNodeData }> = ({ data }) => {
  const { agent } = data;
  
  // 节点边框颜色
  const borderColor = agent.status === 'executing' ? '#ef4444' : agent.status === 'thinking' ? '#eab308' : '#3b82f6';

  return (
    <div
      style={{
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#1e2030',
        border: `2px solid ${borderColor}`,
        minWidth: 120,
        textAlign: 'center',
        boxShadow: agent.status === 'executing' ? `0 0 15px ${borderColor}` : 'none',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ backgroundColor: '#3b82f6' }} />
      <RobotOutlined style={{ fontSize: 24, color: borderColor, marginBottom: 4 }} />
      <div style={{ color: '#e5e7eb', fontWeight: 600, fontSize: 12 }}>{agent.name}</div>
      <div style={{ color: '#9ca3af', fontSize: 10, marginTop: 2 }}>
        {agent.status === 'executing' ? '执行中...' : agent.status === 'thinking' ? '思考中' : '空闲'}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ backgroundColor: '#3b82f6' }} />
    </div>
  );
};

const nodeTypes = {
  customAgent: CustomAgentNode,
};

// 模拟数据
const mockAgents: Agent[] = [
  { id: '1', name: '爬虫专家', role: 'researcher', status: 'executing', description: '' },
  { id: '2', name: '数据分析师', role: 'researcher', status: 'idle', description: '' },
  { id: '3', name: '战略顾问', role: 'developer', status: 'idle', description: '' },
  { id: '4', name: '合规审查', role: 'auditor', status: 'waiting', description: '' },
];

const initialNodes: Node<CustomNodeData>[] = [
  { id: 'start', type: 'input', data: { label: '开始' }, position: { x: 50, y: 200 }, style: { backgroundColor: '#1e2030', border: '2px solid #22c55e', color: '#22c55e' } },
  { id: '1', type: 'customAgent', data: { agent: mockAgents[0] }, position: { x: 200, y: 100 } },
  { id: '2', type: 'customAgent', data: { agent: mockAgents[1] }, position: { x: 400, y: 200 } },
  { id: '3', type: 'customAgent', data: { agent: mockAgents[2] }, position: { x: 600, y: 100 } },
  { id: '4', type: 'customAgent', data: { agent: mockAgents[3] }, position: { x: 800, y: 200 }, style: { borderStyle: 'dashed' } },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: 'start', target: '1', animated: false, style: { stroke: '#374151', strokeWidth: 2 } },
  { id: 'e2-3', source: '1', target: '2', animated: true, style: { stroke: '#3b82f6', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' } },
  { id: 'e3-4', source: '2', target: '3', animated: false, style: { stroke: '#374151', strokeWidth: 2 } },
  { id: 'e4-5', source: '3', target: '4', animated: false, style: { stroke: '#374151', strokeWidth: 2, strokeDasharray: '5,5' } },
];

const CanvasContent: React.FC = () => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const reactFlowInstance = useRef<any>(null);

  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: '#3b82f6' } }, eds)),
    [setEdges]
  );

  const onInit = useCallback((instance: any) => {
    reactFlowInstance.current = instance;
    instance.fitView();
  }, []);

  return (
    <div ref={reactFlowWrapper} style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={onInit}
        nodeTypes={nodeTypes}
        fitView
        style={{ backgroundColor: '#0f1117' }}
      >
        <Background color="#1e2030" gap={20} />
        <Controls style={{ backgroundColor: '#1e2030', border: '1px solid #374151', color: '#e5e7eb' }} />
      </ReactFlow>
    </div>
  );
};

const Canvas: React.FC = () => (
  <ReactFlowProvider>
    <CanvasContent />
  </ReactFlowProvider>
);

export default Canvas;