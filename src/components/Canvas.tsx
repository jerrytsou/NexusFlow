import React, { useEffect, useCallback } from "react";
import ReactFlow, {
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  NodeTypes,
  Handle,
  Position,
} from "reactflow";
import "reactflow/dist/style.css";
import { useAgentStore } from "../store/useAgentStore";
import { useTaskStore } from "../store/useTaskStore";
import { Typography, Tag, Button } from "antd";
import { SaveOutlined, PlusOutlined } from "@ant-design/icons";

const { Text } = Typography;

// 自定义节点组件
const StartNode = ({ data }: any) => (
  <div
    style={{
      width: 100,
      height: 60,
      backgroundColor: "#10b981",
      borderRadius: 8,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "white",
      fontWeight: "bold",
    }}
  >
    <Handle type="source" position={Position.Right} id="a" />
    {data.label || "开始"}
  </div>
);

const EndNode = ({ data }: any) => (
  <div
    style={{
      width: 100,
      height: 60,
      backgroundColor: "#ef4444",
      borderRadius: 8,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "white",
      fontWeight: "bold",
    }}
  >
    <Handle type="target" position={Position.Left} id="a" />
    {data.label || "结束"}
  </div>
);

const AgentNode = ({ data }: any) => (
  <div
    style={{
      width: 180,
      minHeight: 80,
      backgroundColor: "#3b82f6",
      borderRadius: 8,
      padding: 8,
      color: "white",
    }}
  >
    <Handle type="target" position={Position.Left} id="a" />
    <div style={{ textAlign: "center" }}>
      <Text strong style={{ fontSize: 14 }}>
        {data.label || "智能体"}
      </Text>
      {data.agent?.type && (
        <Tag size="small" style={{ marginTop: 4 }}>
          {data.agent.type === "worker"
            ? "执行型"
            : data.agent.type === "advisor"
              ? "顾问型"
              : "监督型"}
        </Tag>
      )}
    </div>
    <Handle type="source" position={Position.Right} id="a" />
  </div>
);

const nodeTypes: NodeTypes = {
  start: StartNode,
  end: EndNode,
  agent: AgentNode,
  default: AgentNode,
};

const Canvas: React.FC = () => {
  const { nodes, edges, setNodes, setEdges, addAgentToCanvas } =
    useAgentStore();
  const { currentTask, saveGraphToTask } = useTaskStore();

  const [rfNodes, setRFNodes, onNodesChange] = useNodesState(nodes);
  const [rfEdges, setRFEdges, onEdgesChange] = useEdgesState(edges);

  useEffect(() => {
    setNodes(rfNodes);
  }, [rfNodes, setNodes]);

  useEffect(() => {
    setEdges(rfEdges);
  }, [rfEdges, setEdges]);

  useEffect(() => {
    if (currentTask?.agentGraph) {
      setRFNodes(currentTask.agentGraph.nodes);
      setRFEdges(currentTask.agentGraph.edges);
    }
  }, [currentTask, setRFNodes, setRFEdges]);

  const onConnect = useCallback(
    (params: any) => setRFEdges((eds) => addEdge(params, eds)),
    [setRFEdges],
  );

  const saveGraph = useCallback(() => {
    if (currentTask) {
      saveGraphToTask(currentTask.id, rfNodes, rfEdges);
      alert("流程图已保存到当前任务！");
    }
  }, [currentTask, rfNodes, rfEdges, saveGraphToTask]);

  // 添加开始节点
  const addStartNode = () => {
    const newNode = {
      id: `start_${Date.now()}`,
      type: "start",
      position: { x: 100, y: 200 },
      data: { label: "开始", type: "start" },
    };
    setRFNodes((prev) => [...prev, newNode]);
  };

  // 添加结束节点
  const addEndNode = () => {
    const newNode = {
      id: `end_${Date.now()}`,
      type: "end",
      position: { x: 700, y: 200 },
      data: { label: "结束", type: "end" },
    };
    setRFNodes((prev) => [...prev, newNode]);
  };

  return (
    <div style={{ height: "100%", width: "100%", position: "relative" }}>
      <div
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          zIndex: 10,
          display: "flex",
          gap: 8,
          background: "rgba(255,255,255,0.9)",
          padding: 8,
          borderRadius: 8,
        }}
      >
        <Button
          onClick={saveGraph}
          icon={<SaveOutlined />}
          type="primary"
          size="small"
        >
          保存流程图
        </Button>
        <Button onClick={addStartNode} icon={<PlusOutlined />} size="small">
          添加开始节点
        </Button>
        <Button onClick={addEndNode} icon={<PlusOutlined />} size="small">
          添加结束节点
        </Button>
      </div>

      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
      >
        <Controls />
        <Background color="#aaa" gap={16} />
      </ReactFlow>
    </div>
  );
};

export default Canvas;
