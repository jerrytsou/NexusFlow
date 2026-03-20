import React, { useState, useEffect } from "react";
import { Modal, Form, Input, Select, Button, Space, Typography } from "antd";
import { Task } from "../types";
import { useTaskStore } from "../store/useTaskStore";
import { useAgentStore } from "../store/useAgentStore";

const { Title, Text } = Typography;
const { Option } = Select;

interface TaskFormProps {
  visible: boolean;
  taskId: string | null;
  onCancel: () => void;
  onOk: () => void;
}

const TaskForm: React.FC<TaskFormProps> = ({
  visible,
  taskId,
  onCancel,
  onOk,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const getTaskById = useTaskStore((state) => state.getTaskById);
  const createTask = useTaskStore((state) => state.createTask);
  const updateTask = useTaskStore((state) => state.updateTask);
  const nodes = useAgentStore((state) => state.nodes);
  const edges = useAgentStore((state) => state.edges);

  useEffect(() => {
    if (visible && taskId) {
      const task = getTaskById(taskId);
      if (task) {
        form.setFieldsValue({
          name: task.name,
          desc: task.desc,
          status: task.status,
        });
      }
    } else if (visible) {
      form.resetFields();
    }
  }, [visible, taskId, form]);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();

      const taskData = {
        name: values.name,
        desc: values.desc,
        status: values.status || "draft",
        agentGraph: { nodes: nodes, edges: edges },
      };

      if (taskId) updateTask(taskId, taskData);
      else createTask(taskData);

      onOk();
      form.resetFields();
    } catch (error) {
      console.error("保存任务失败:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={taskId ? "编辑任务" : "新建任务"}
      open={visible}
      onCancel={onCancel}
      onOk={handleSubmit}
      confirmLoading={loading}
      width={600}
    >
      <Form form={form} layout="vertical" initialValues={{ status: "draft" }}>
        <Space direction="vertical" size="large" style={{ width: "100%" }}>
          <Title level={5}>任务基本信息</Title>
          <Form.Item
            name="name"
            label="任务名称"
            rules={[{ required: true, message: "请输入任务名称" }]}
          >
            <Input placeholder="例如：竞品XX新品发布分析" />
          </Form.Item>

          <Form.Item
            name="desc"
            label="任务描述"
            rules={[{ required: true, message: "请输入任务描述" }]}
          >
            <Input.TextArea rows={3} placeholder="请详细描述任务目标和要求" />
          </Form.Item>

          <Form.Item name="status" label="任务状态" disabled={!!taskId}>
            <Select>
              <Option value="draft">草稿</Option>
              <Option value="running">运行中</Option>
            </Select>
          </Form.Item>

          <div
            style={{
              marginTop: 16,
              padding: 16,
              backgroundColor: "#f5f5f5",
              borderRadius: 8,
            }}
          >
            <Text type="secondary">
              ⚠️ 任务创建后，当前画布中的智能体流程会自动绑定到该任务
            </Text>
          </div>
        </Space>
      </Form>
    </Modal>
  );
};

export default TaskForm;
