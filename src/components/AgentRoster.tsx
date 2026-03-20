import React, { useState } from "react";
import { Typography, Space, Button, Popconfirm, message } from "antd";
import {
  RobotOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
} from "@ant-design/icons";
import { useAgentStore } from "../store/useAgentStore";
import { AgentExecutor } from "../agent-adapters/AgentExecutor";
import AgentConfig from "./AgentConfig";

const { Title, Text } = Typography;

const StatusDot: React.FC<{ status: string }> = ({ status }) => {
  const colorMap = {
    idle: "#22c55e",
    thinking: "#eab308",
    executing: "#ef4444",
    waiting: "#6b7280",
    failed: "#ef4444",
    success: "#22c55e",
    offline: "#6b7280",
  };
  return (
    <span
      style={{
        width: 10,
        height: 10,
        borderRadius: "50%",
        backgroundColor: colorMap[status] || colorMap.idle,
        display: "inline-block",
        marginRight: 8,
        boxShadow:
          status !== "waiting" && status !== "offline"
            ? `0 0 8px ${colorMap[status] || colorMap.idle}`
            : "none",
        animation:
          status === "thinking" || status === "executing"
            ? "pulse 1.5s infinite"
            : "none",
      }}
    />
  );
};

const getStatusText = (status: string) => {
  const textMap = {
    idle: "空闲",
    executing: "执行中",
    thinking: "思考中",
    waiting: "等待中",
    failed: "执行失败",
    success: "执行成功",
    offline: "已离线",
  };
  return textMap[status] || "未知状态";
};

const AgentRoster: React.FC = () => {
  const [configVisible, setConfigVisible] = useState(false);
  const [currentAgentId, setCurrentAgentId] = useState<string | null>(null);

  const agents = useAgentStore((state) => state.agents);
  const selectedAgentId = useAgentStore((state) => state.selectedAgentId);
  const setSelectedAgentId = useAgentStore((state) => state.setSelectedAgentId);
  const deleteAgent = useAgentStore((state) => state.deleteAgent);
  const updateAgentStatus = useAgentStore((state) => state.updateAgentStatus);

  const handleConfigOpen = (id: string | null = null) => {
    setCurrentAgentId(id);
    setConfigVisible(true);
  };

  const handleDelete = (id: string) => {
    try {
      deleteAgent(id);
      message.success("智能体删除成功");
    } catch (error) {
      message.error("智能体删除失败");
    }
  };

  const toggleAgentStatus = async (id: string, status: string) => {
    const agent = useAgentStore.getState().getAgentById(id);
    if (!agent) return;

    try {
      if (status === "executing") {
        updateAgentStatus(id, "idle");
        message.success(`智能体 ${agent.name} 已暂停`);
      } else {
        updateAgentStatus(id, "executing");
        const result = await AgentExecutor.execute(agent, {
          inputs: agent.config.params,
          stream: false,
        });
        if (result.success) {
          message.success(`智能体 ${agent.name} 执行成功`);
        } else {
          message.error(`智能体 ${agent.name} 执行失败: ${result.error}`);
        }
      }
    } catch (error: any) {
      message.error(`智能体 ${agent.name} 操作失败: ${error.message}`);
    }
  };

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#0f1117",
      }}
    >
      <div
        style={{
          padding: 16,
          borderBottom: "1px solid #374151",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <Title level={5} style={{ color: "#e5e7eb", margin: 0 }}>
          智能体花名册
        </Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="small"
          onClick={() => handleConfigOpen()}
          style={{ backgroundColor: "#3b82f6", borderColor: "#3b82f6" }}
        >
          新建智能体
        </Button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          {agents.map((agent) => (
            <div
              key={agent.id}
              style={{
                padding: 16,
                backgroundColor:
                  selectedAgentId === agent.id ? "#2a2d3e" : "#1e2030",
                borderRadius: 8,
                cursor: "pointer",
                transition: "all 0.2s",
                border:
                  selectedAgentId === agent.id ? "1px solid #3b82f6" : "none",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
              onClick={() => setSelectedAgentId(agent.id)}
            >
              <div style={{ display: "flex", alignItems: "center" }}>
                <RobotOutlined
                  style={{ fontSize: 24, color: "#3b82f6", marginRight: 12 }}
                />
                <div>
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <StatusDot status={agent.status} />
                    <Text strong style={{ color: "#e5e7eb", fontSize: 14 }}>
                      {agent.name}
                    </Text>
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "#9ca3af",
                      marginBottom: 6,
                      marginLeft: 18,
                    }}
                  >
                    类型：{agent.type} | 状态：{getStatusText(agent.status)}
                  </div>
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 12,
                      marginLeft: 18,
                      marginTop: 4,
                      display: "block",
                    }}
                  >
                    {agent.description}
                  </Text>
                </div>
              </div>

              <Space size="small">
                <Button
                  type="text"
                  icon={
                    agent.status === "executing" ? (
                      <PauseCircleOutlined />
                    ) : (
                      <PlayCircleOutlined />
                    )
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleAgentStatus(agent.id, agent.status);
                  }}
                  style={{
                    color: agent.status === "executing" ? "#ef4444" : "#22c55e",
                  }}
                  disabled={agent.status === "offline"}
                />
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleConfigOpen(agent.id);
                  }}
                  style={{ color: "#3b82f6" }}
                />
                <Popconfirm
                  title="确定删除该智能体吗？"
                  onConfirm={() => handleDelete(agent.id)}
                  okText="删除"
                  cancelText="取消"
                >
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    onClick={(e) => e.stopPropagation()}
                    style={{ color: "#ef4444" }}
                  />
                </Popconfirm>
              </Space>
            </div>
          ))}
        </Space>
      </div>

      <AgentConfig
        visible={configVisible}
        agentId={currentAgentId}
        onCancel={() => setConfigVisible(false)}
        onOk={() => {
          setConfigVisible(false);
          message.success("智能体配置保存成功");
        }}
      />
    </div>
  );
};

export default AgentRoster;
