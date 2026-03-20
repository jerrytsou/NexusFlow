import React, { useEffect } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  InputNumber,
  Button,
  Tabs,
  message,
} from "antd";
import { SaveOutlined, DeleteOutlined } from "@ant-design/icons";
import { useAgentStore } from "../store/useAgentStore";
import { Agent } from "../types";

const { Option } = Select;
const { TabPane } = Tabs;

interface Props {
  visible: boolean;
  agentId: string | null;
  onCancel: () => void;
}

const AgentConfigPanel: React.FC<Props> = ({ visible, agentId, onCancel }) => {
  // 确保 Form 实例正确创建
  const [form] = Form.useForm();
  const [adapterForm] = Form.useForm();
  const {
    agents,
    addAgent,
    updateAgent,
    deleteAgent,
    getAgentById,
    saveAgents,
  } = useAgentStore();

  useEffect(() => {
    if (visible && agentId) {
      const agent = getAgentById(agentId);
      if (agent) {
        form.resetFields();
        adapterForm.resetFields();

        form.setFieldsValue({
          name: agent.name,
          type: agent.type,
          desc: agent.description,
          timeout: agent.config.timeout,
          priority: agent.config.priority,
          prompt: agent.config.params.prompt,
        });

        adapterForm.setFieldsValue({
          adapterType: agent.config.adapterConfig.type,
          adapterName: agent.config.adapterConfig.name,
          endpoint: agent.config.adapterConfig.endpoint,
          apiKey: agent.config.adapterConfig.apiKey,
          model: agent.config.adapterConfig.extra?.model,
          temperature: agent.config.adapterConfig.extra?.temperature,
          maxTokens: agent.config.adapterConfig.extra?.maxTokens,
        });
      }
    } else {
      form.resetFields();
      adapterForm.resetFields();
    }
  }, [visible, agentId, form, adapterForm]);

  const handleSave = async () => {
    try {
      const basic = await form.validateFields();
      const adapter = await adapterForm.validateFields();

      const agentData = {
        name: basic.name,
        type: basic.type,
        description: basic.desc,
        config: {
          timeout: basic.timeout,
          priority: basic.priority,
          params: { prompt: basic.prompt },
          adapterConfig: {
            id: agentId
              ? getAgentById(agentId)?.config.adapterConfig.id
              : `adapter_${Date.now()}`,
            name: adapter.adapterName,
            type: adapter.adapterType,
            endpoint: adapter.endpoint,
            apiKey: adapter.apiKey,
            extra: {
              model: adapter.model,
              temperature: adapter.temperature,
              maxTokens: adapter.maxTokens,
            },
          },
          heartbeat: { enabled: true, interval: 5000, retry: 3, maxOffline: 5 },
        },
      };

      if (agentId) {
        updateAgent(agentId, agentData);
        message.success("智能体更新成功");
      } else {
        addAgent(agentData);
        message.success("智能体创建成功");
      }
      saveAgents();
      onCancel();
    } catch (err) {
      message.error("保存失败，请检查表单填写是否完整");
    }
  };

  const handleDelete = () => {
    if (agentId) {
      deleteAgent(agentId);
      saveAgents();
      message.success("智能体已删除");
      onCancel();
    }
  };

  return (
    <Modal
      title={agentId ? "编辑智能体" : "新建智能体"}
      open={visible}
      onCancel={onCancel}
      width={800}
      destroyOnHidden={true} // 修复：替换 destroyOnClose 为 destroyOnHidden
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        agentId && (
          <Button
            key="del"
            danger
            onClick={handleDelete}
            icon={<DeleteOutlined />}
          >
            删除
          </Button>
        ),
        <Button
          key="save"
          type="primary"
          onClick={handleSave}
          icon={<SaveOutlined />}
        >
          保存
        </Button>,
      ]}
    >
      <Tabs defaultActiveKey="basic">
        <TabPane tab="基础配置" key="basic">
          {/* 确保传递 form prop */}
          <Form
            form={form}
            layout="vertical"
            labelCol={{ span: 4 }}
            wrapperCol={{ span: 20 }}
            initialValues={{
              timeout: 30,
              priority: "medium",
              prompt: "你是智能助手",
            }}
          >
            <Form.Item
              name="name"
              label="名称"
              rules={[{ required: true, message: "请输入智能体名称" }]}
            >
              <Input placeholder="智能体名称" />
            </Form.Item>
            <Form.Item
              name="type"
              label="类型"
              rules={[{ required: true, message: "请选择智能体类型" }]}
            >
              <Select placeholder="选择智能体类型">
                <Option value="worker">执行型</Option>
                <Option value="advisor">顾问型</Option>
                <Option value="supervisor">监督型</Option>
              </Select>
            </Form.Item>
            <Form.Item
              name="desc"
              label="描述"
              rules={[{ required: true, message: "请输入智能体描述" }]}
            >
              <Input.TextArea rows={3} placeholder="智能体功能描述" />
            </Form.Item>
            <Form.Item
              name="timeout"
              label="超时(秒)"
              rules={[{ required: true, message: "请输入超时时间" }]}
            >
              <InputNumber min={5} max={300} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item
              name="priority"
              label="优先级"
              rules={[{ required: true, message: "请选择优先级" }]}
            >
              <Select placeholder="选择优先级">
                <Option value="low">低</Option>
                <Option value="medium">中</Option>
                <Option value="high">高</Option>
              </Select>
            </Form.Item>
            <Form.Item
              name="prompt"
              label="默认提示词"
              rules={[{ required: true, message: "请输入默认提示词" }]}
            >
              <Input.TextArea rows={4} placeholder="执行提示词" />
            </Form.Item>
          </Form>
        </TabPane>

        <TabPane tab="AI适配器" key="adapter">
          {/* 确保传递 form prop */}
          <Form
            form={adapterForm}
            layout="vertical"
            labelCol={{ span: 4 }}
            wrapperCol={{ span: 20 }}
            initialValues={{
              adapterType: "openai",
              adapterName: "GPT-3.5",
              endpoint: "https://api.openai.com/v1/chat/completions",
              model: "gpt-3.5-turbo",
              temperature: 0.7,
              maxTokens: 1024,
            }}
          >
            <Form.Item
              name="adapterType"
              label="类型"
              rules={[{ required: true, message: "请选择适配器类型" }]}
            >
              <Select
                placeholder="选择适配器类型"
                onChange={(v) => {
                  if (v === "openai") {
                    adapterForm.setFieldsValue({
                      endpoint: "https://api.openai.com/v1/chat/completions",
                      model: "gpt-3.5-turbo",
                    });
                  }
                  if (v === "dashscope") {
                    adapterForm.setFieldsValue({
                      endpoint:
                        "https://dashscope.aliyuncs.com/compatible-mode/v1",
                      model: "qwen-turbo",
                    });
                  }
                }}
              >
                <Option value="openai">OpenAI</Option>
                <Option value="dashscope">通义千问</Option>
              </Select>
            </Form.Item>
            <Form.Item
              name="adapterName"
              label="适配器名称"
              rules={[{ required: true, message: "请输入适配器名称" }]}
            >
              <Input placeholder="例如：GPT-4" />
            </Form.Item>
            <Form.Item
              name="endpoint"
              label="API地址"
              rules={[{ required: true, message: "请输入API地址" }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="apiKey"
              label="API Key"
              rules={[{ required: true, message: "请输入API Key" }]}
            >
              <Input.Password placeholder="API密钥" />
            </Form.Item>
            <Form.Item
              name="model"
              label="模型名称"
              rules={[{ required: true, message: "请输入模型名称" }]}
            >
              <Input placeholder="gpt-3.5-turbo/qwen-turbo" />
            </Form.Item>
            <Form.Item name="temperature" label="温度系数">
              <InputNumber
                min={0}
                max={2}
                step={0.1}
                style={{ width: "100%" }}
              />
            </Form.Item>
            <Form.Item name="maxTokens" label="最大Token">
              <InputNumber min={100} max={8000} style={{ width: "100%" }} />
            </Form.Item>
          </Form>
        </TabPane>
      </Tabs>
    </Modal>
  );
};

export default AgentConfigPanel;
