import React, { useState } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  Button,
  Typography,
  Space,
  message,
} from "antd";
import { SendOutlined, LoadingOutlined } from "@ant-design/icons";
import { useAgentStore } from "../store/useAgentStore";
import { useTaskStore } from "../store/useTaskStore";
import { generateFlowFromPrompt } from "../utils/api";
import { FlowGeneratePrompt } from "../types";

const { TextArea } = Input;
const { Title, Text } = Typography;
const { Option } = Select;

interface Props {
  visible: boolean;
  onCancel: () => void;
}

const FlowGenerator: React.FC<Props> = ({ visible, onCancel }) => {
  // 确保 Form 实例正确创建
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [generatedExplanation, setGeneratedExplanation] = useState("");

  const { agents, updateCanvas, clearCanvas } = useAgentStore();
  const { currentTask } = useTaskStore();

  const handleGenerate = async () => {
    if (!currentTask) {
      message.error("请先选择任务");
      return;
    }

    try {
      setLoading(true);
      const values = await form.validateFields();

      const prompt: FlowGeneratePrompt = {
        description: values.description,
        agentIds: values.agentIds,
      };

      if (prompt.agentIds.length === 0) {
        message.error("请至少选择一个智能体");
        setLoading(false);
        return;
      }

      // 创建智能体映射
      const agentMap: Record<string, any> = {};
      agents.forEach((agent) => {
        agentMap[agent.id] = agent;
      });

      // 生成流程
      const abortController = new AbortController();
      const generatedFlow = await generateFlowFromPrompt(
        prompt,
        agentMap,
        abortController.signal,
      );

      // 清空现有画布并更新为新流程
      clearCanvas();
      updateCanvas(generatedFlow.nodes, generatedFlow.edges);

      // 保存到当前任务
      if (currentTask) {
        useTaskStore
          .getState()
          .saveGraphToTask(
            currentTask.id,
            generatedFlow.nodes,
            generatedFlow.edges,
          );
      }

      setGeneratedExplanation(generatedFlow.explanation);
      message.success("流程图生成成功！");
    } catch (error) {
      console.error("Flow generation error:", error);
      message.error(`生成失败：${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    form.resetFields();
    setGeneratedExplanation("");
  };

  return (
    <Modal
      title="自然语言生成流程图"
      open={visible}
      onCancel={onCancel}
      width={800}
      destroyOnHidden={true} // 修复：替换 destroyOnClose 为 destroyOnHidden
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button key="reset" onClick={handleReset}>
          重置
        </Button>,
        <Button
          key="generate"
          type="primary"
          onClick={handleGenerate}
          loading={loading}
          icon={loading ? <LoadingOutlined /> : <SendOutlined />}
        >
          生成流程图
        </Button>,
      ]}
    >
      {/* 修复：替换 direction 为 orientation */}
      <Space orientation="vertical" size="large" style={{ width: "100%" }}>
        <Title level={5}>请描述你想要的流程</Title>
        <Text type="secondary">
          示例："先使用数据分析智能体处理销售数据，然后用报告生成智能体生成可视化报告，最后用邮件发送智能体发送给管理员"
        </Text>

        {/* 确保传递 form prop */}
        <Form form={form} layout="vertical">
          <Form.Item
            name="description"
            rules={[{ required: true, message: "请输入流程描述" }]}
          >
            <TextArea
              rows={4}
              placeholder="请用自然语言描述你想要的流程..."
              style={{ background: "#f5f5f5" }}
            />
          </Form.Item>

          <Form.Item
            name="agentIds"
            label="选择可用智能体"
            rules={[{ required: true, message: "请选择至少一个智能体" }]}
          >
            <Select
              mode="multiple"
              placeholder="选择流程中要使用的智能体"
              style={{ width: "100%" }}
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
          </Form.Item>
        </Form>

        {generatedExplanation && (
          <div
            style={{
              marginTop: 20,
              padding: 16,
              backgroundColor: "#f0f8ff",
              borderRadius: 8,
              border: "1px solid #e6f7ff",
            }}
          >
            <Title level={5} style={{ margin: 0, color: "#1890ff" }}>
              生成结果说明
            </Title>
            <Text style={{ marginTop: 8, display: "block" }}>
              {generatedExplanation}
            </Text>
          </div>
        )}
      </Space>
    </Modal>
  );
};

export default FlowGenerator;
