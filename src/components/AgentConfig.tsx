import React, { useState, useEffect } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  InputNumber,
  Button,
  Space,
  Typography,
} from "antd";
import { Agent, AgentAdapterConfig } from "../types";
import { useAgentStore } from "../store/useAgentStore";

const { Title, Text } = Typography;
const { Option } = Select;

interface AgentConfigProps {
  visible: boolean;
  agentId: string | null;
  onCancel: () => void;
  onOk: () => void;
}

const AgentConfig: React.FC<AgentConfigProps> = ({
  visible,
  agentId,
  onCancel,
  onOk,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const getAgentById = useAgentStore((state) => state.getAgentById);
  const updateAgent = useAgentStore((state) => state.updateAgent);
  const createAgent = useAgentStore((state) => state.createAgent);

  useEffect(() => {
    if (visible && agentId) {
      const agent = getAgentById(agentId);
      if (agent) {
        const { name, type, status, description, config } = agent;
        form.setFieldsValue({
          name,
          type,
          status,
          description,
          timeout: config.timeout,
          priority: config.priority,
          adapterType: config.adapterConfig?.type,
          adapterName: config.adapterConfig?.name,
          adapterEndpoint: config.adapterConfig?.endpoint,
          adapterApiKey: config.adapterConfig?.apiKey,
          adapterModel: config.adapterConfig?.extra?.model,
          heartbeatEnabled: config.heartbeat?.enabled,
          heartbeatInterval: config.heartbeat?.interval,
          heartbeatRetry: config.heartbeat?.retry,
          heartbeatMaxOffline: config.heartbeat?.maxOffline,
          ...config.params,
        });
      }
    } else if (visible) {
      form.resetFields();
    }
  }, [visible, agentId, form]);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();

      const adapterConfig: AgentAdapterConfig = {
        id: agentId || `adapter-${Date.now()}`,
        name: values.adapterName || `${values.type}-adapter`,
        type: values.adapterType as "dify" | "openclaw" | "openai" | "ollama",
        endpoint: values.adapterEndpoint,
        apiKey: values.adapterApiKey,
        extra: {
          model: values.adapterModel,
          isWorkflow: values.adapterType === "dify" ? true : false,
          skillName: values.adapterType === "openclaw" ? "browser-crawler" : "",
        },
      };

      const agentData = {
        name: values.name,
        type: values.type,
        status: values.status || "idle",
        description: values.description,
        config: {
          timeout: values.timeout,
          priority: values.priority,
          params: {
            url: values.url || "",
            depth: values.depth || "",
            method: values.method || "",
            threshold: values.threshold || "",
            model: values.model || "",
            temperature: values.temperature || "",
            rules: values.rules || "",
            strict: values.strict || "",
            format: values.format || "",
            style: values.style || "",
          },
          adapterConfig,
          heartbeat: {
            enabled: values.heartbeatEnabled || false,
            interval: values.heartbeatInterval || 5000,
            retry: values.heartbeatRetry || 3,
            maxOffline: values.heartbeatMaxOffline || 5,
          },
        },
      };

      if (agentId) {
        updateAgent(agentId, agentData);
      } else {
        createAgent(agentData);
      }

      onOk();
      form.resetFields();
    } catch (error) {
      console.error("配置智能体失败:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={agentId ? "编辑智能体" : "新建智能体"}
      open={visible}
      onCancel={onCancel}
      onOk={handleSubmit}
      confirmLoading={loading}
      width={800}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          status: "idle",
          timeout: 30,
          priority: "medium",
          heartbeatEnabled: true,
          heartbeatInterval: 5000,
          heartbeatRetry: 3,
          heartbeatMaxOffline: 5,
        }}
      >
        <Space direction="vertical" size="large" style={{ width: "100%" }}>
          <Title level={5}>基础信息</Title>
          <Form.Item
            name="name"
            label="智能体名称"
            rules={[{ required: true, message: "请输入智能体名称" }]}
          >
            <Input placeholder="例如：爬虫专家、数据分析师" />
          </Form.Item>

          <Form.Item
            name="type"
            label="智能体类型"
            rules={[{ required: true, message: "请选择智能体类型" }]}
          >
            <Select placeholder="选择智能体类型">
              <Option value="crawler">爬虫专家</Option>
              <Option value="analyst">数据分析师</Option>
              <Option value="advisor">战略顾问</Option>
              <Option value="reviewer">合规审查</Option>
              <Option value="formatter">排版助手</Option>
            </Select>
          </Form.Item>

          <Form.Item name="status" label="初始状态">
            <Select>
              <Option value="idle">空闲</Option>
              <Option value="waiting">等待</Option>
            </Select>
          </Form.Item>

          <Form.Item name="description" label="描述信息">
            <Input.TextArea rows={2} placeholder="请输入智能体的功能描述" />
          </Form.Item>

          <Title level={5}>运行配置</Title>
          <Form.Item
            name="timeout"
            label="超时时间(秒)"
            rules={[{ required: true, message: "请输入超时时间" }]}
          >
            <InputNumber min={5} max={300} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item
            name="priority"
            label="优先级"
            rules={[{ required: true, message: "请选择优先级" }]}
          >
            <Select>
              <Option value="low">低</Option>
              <Option value="medium">中</Option>
              <Option value="high">高</Option>
            </Select>
          </Form.Item>

          <Title level={5}>适配器配置</Title>
          <Form.Item
            name="adapterType"
            label="适配器类型"
            rules={[{ required: true, message: "请选择适配器类型" }]}
          >
            <Select>
              <Option value="dify">Dify（工作流/聊天机器人）</Option>
              <Option value="openclaw">OpenClaw（自动化/爬虫）</Option>
              <Option value="openai">OpenAI兼容（云上大模型）</Option>
              <Option value="ollama">Ollama（本地大模型）</Option>
            </Select>
          </Form.Item>

          <Form.Item name="adapterName" label="适配器名称">
            <Input placeholder="例如：Dify竞品分析适配器" />
          </Form.Item>

          <Form.Item
            name="adapterEndpoint"
            label="服务地址"
            rules={[{ required: true, message: "请输入服务地址" }]}
          >
            <Input placeholder="服务地址" />
          </Form.Item>

          <Form.Item name="adapterApiKey" label="API密钥">
            <Input placeholder="云上服务必填，本地服务可选填任意值" />
          </Form.Item>

          <Form.Item name="adapterModel" label="模型名称">
            <Input placeholder="例如：qwen2:7b / gpt-4o / qwen-max" />
          </Form.Item>

          <Title level={5}>心跳配置</Title>
          <Form.Item name="heartbeatEnabled" label="开启心跳">
            <Select>
              <Option value={true}>是</Option>
              <Option value={false}>否</Option>
            </Select>
          </Form.Item>

          <Form.Item name="heartbeatInterval" label="心跳间隔(ms)">
            <InputNumber min={1000} max={30000} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item name="heartbeatRetry" label="失败重试次数">
            <InputNumber min={1} max={10} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item name="heartbeatMaxOffline" label="最大离线次数">
            <InputNumber min={1} max={10} style={{ width: "100%" }} />
          </Form.Item>

          <Title level={5}>自定义参数</Title>
          <Form.Item name="url" label="目标URL（爬虫专用）">
            <Input placeholder="https://example.com" />
          </Form.Item>

          <Form.Item name="model" label="AI模型（顾问专用）">
            <Input placeholder="gpt-4 / claude-3" />
          </Form.Item>

          <Form.Item name="format" label="输出格式（排版专用）">
            <Select>
              <Option value="markdown">Markdown</Option>
              <Option value="html">HTML</Option>
              <Option value="text">纯文本</Option>
            </Select>
          </Form.Item>
        </Space>
      </Form>
    </Modal>
  );
};

export default AgentConfig;
