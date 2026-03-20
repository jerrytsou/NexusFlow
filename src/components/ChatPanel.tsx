import React, { useState, useRef, useEffect } from "react";
import {
  Input,
  Button,
  Typography,
  Card,
  Select,
  message,
  Space,
  Avatar,
} from "antd";
import {
  SendOutlined,
  UserOutlined,
  RobotOutlined,
  ClearOutlined,
} from "@ant-design/icons";
import { useAgentStore } from "../store/useAgentStore";
import { executeAgent } from "../utils/api";

const { Option } = Select;
const { Text, Title } = Typography;
const { TextArea } = Input;

interface ChatMessage {
  id: string;
  role: "user" | "agent";
  content: string;
  timestamp: number;
  agentId?: string;
}

const ChatPanel: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const messageListRef = useRef<HTMLDivElement>(null);

  const { agents } = useAgentStore();

  // 滚动到底部
  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages]);

  // 发送消息
  const handleSend = async () => {
    if (!inputValue.trim()) return;
    if (!selectedAgentId) {
      message.error("请选择要对话的智能体");
      return;
    }

    const agent = agents.find((a) => a.id === selectedAgentId);
    if (!agent) {
      message.error("选中的智能体不存在");
      return;
    }

    // 验证API Key
    if (!agent.config.adapterConfig.apiKey) {
      message.error("请先配置智能体的API Key");
      return;
    }

    // 添加用户消息
    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      role: "user",
      content: inputValue,
      timestamp: Date.now(),
      agentId: selectedAgentId,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setLoading(true);

    try {
      // 调用智能体API
      const abortController = new AbortController();
      const result = await executeAgent(
        agent,
        {
          prompt: inputValue,
          context: messages.map((m) => ({ role: m.role, content: m.content })),
        },
        abortController.signal,
      );

      // 添加智能体回复
      const agentMessage: ChatMessage = {
        id: `msg_${Date.now()}_agent`,
        role: "agent",
        content: result.success
          ? result.data || "暂无回复"
          : `错误：${result.error}`,
        timestamp: Date.now(),
        agentId: selectedAgentId,
      };
      setMessages((prev) => [...prev, agentMessage]);

      if (!result.success) {
        message.error(`智能体回复失败：${result.error}`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "未知错误";
      const errorMessage: ChatMessage = {
        id: `msg_${Date.now()}_error`,
        role: "agent",
        content: `对话失败：${errorMsg}`,
        timestamp: Date.now(),
        agentId: selectedAgentId,
      };
      setMessages((prev) => [...prev, errorMessage]);
      message.error(`对话失败：${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // 清空对话
  const handleClear = () => {
    setMessages([]);
  };

  // 格式化时间
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div
      style={{
        padding: 16,
        height: "100%",
        background: "#1e2030",
        color: "white",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Card style={{ background: "#25273b", border: "none", marginBottom: 16 }}>
        <Space
          direction="horizontal"
          justify="space-between"
          style={{ width: "100%" }}
        >
          <Title level={4} style={{ margin: 0, color: "white" }}>
            智能体对话
          </Title>
          <Space>
            <Select
              placeholder="选择对话智能体"
              value={selectedAgentId}
              onChange={setSelectedAgentId}
              style={{ width: 200 }}
            >
              {agents.map((agent) => (
                <Option key={agent.id} value={agent.id}>
                  {agent.name} (
                  {agent.type === "worker"
                    ? "执行型"
                    : agent.type === "advisor"
                      ? "顾问型"
                      : "监督型"}
                  )
                </Option>
              ))}
            </Select>
            <Button
              onClick={handleClear}
              danger
              size="small"
              icon={<ClearOutlined />}
            >
              清空
            </Button>
          </Space>
        </Space>
      </Card>

      {/* 消息列表 */}
      <div
        ref={messageListRef}
        style={{
          flex: 1,
          overflow: "auto",
          marginBottom: 16,
          padding: 16,
          background: "#0f1117",
          borderRadius: 8,
        }}
      >
        {messages.length === 0 ? (
          <div style={{ textAlign: "center", padding: 32, color: "#9ca3af" }}>
            <Text>暂无对话记录，请选择智能体开始对话</Text>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {messages.map((msg) => (
              <div key={msg.id} style={{ display: "flex", gap: 12 }}>
                <Avatar
                  icon={
                    msg.role === "user" ? <UserOutlined /> : <RobotOutlined />
                  }
                  style={{
                    backgroundColor:
                      msg.role === "user" ? "#3b82f6" : "#10b981",
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 4,
                    }}
                  >
                    <Text
                      strong
                      style={{
                        color: msg.role === "user" ? "#60a5fa" : "#5eead4",
                      }}
                    >
                      {msg.role === "user"
                        ? "我"
                        : agents.find((a) => a.id === msg.agentId)?.name ||
                          "智能体"}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {formatTime(msg.timestamp)}
                    </Text>
                  </div>
                  <Card
                    style={{
                      background: msg.role === "user" ? "#25273b" : "#1e293b",
                      border: "none",
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ whiteSpace: "pre-wrap" }}>
                      {msg.content}
                    </Text>
                  </Card>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 输入框 */}
      <div style={{ display: "flex", gap: 8 }}>
        <TextArea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="输入对话内容..."
          onPressEnter={handleSend}
          style={{
            background: "#25273b",
            borderColor: "#4b5563",
            color: "white",
          }}
          disabled={loading || !selectedAgentId}
          autoSize={{ minRows: 2, maxRows: 4 }}
        />
        <Button
          type="primary"
          onClick={handleSend}
          loading={loading}
          icon={<SendOutlined />}
          disabled={loading || !selectedAgentId || !inputValue.trim()}
          style={{ whiteSpace: "nowrap" }}
        >
          发送
        </Button>
      </div>
    </div>
  );
};

export default ChatPanel;
