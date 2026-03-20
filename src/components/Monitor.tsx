import React from "react";
import {
  Card,
  Statistic,
  Row,
  Col,
  Progress,
  Typography,
  Space,
  Tag,
} from "antd";
import {
  ClockCircleOutlined,
  UserOutlined,
  CheckCircleOutlined,
  AlertOutlined,
} from "@ant-design/icons";
import { useAgentStore } from "../store/useAgentStore";
import { useExecutionHistoryStore } from "../store/useExecutionHistoryStore";
import { currentExecutor } from "../engine/FlowExecutor";

const { Title, Text } = Typography;

const Monitor: React.FC = () => {
  const { agents } = useAgentStore();
  const { records } = useExecutionHistoryStore();

  // 统计数据计算
  const totalAgents = agents.length;
  const runningAgents = agents.filter((a) => a.status === "executing").length;
  const idleAgents = agents.filter((a) => a.status === "idle").length;
  const successExecutions = records.filter(
    (r) => r.status === "success",
  ).length;
  const failedExecutions = records.filter((r) => r.status === "failed").length;
  const totalExecutions = records.length;
  const successRate =
    totalExecutions > 0 ? (successExecutions / totalExecutions) * 100 : 0;

  // 当前执行状态
  const isExecuting = !!currentExecutor;
  const currentExecution = records.find((r) => r.status === "running");

  return (
    <div
      style={{
        padding: 16,
        height: "100%",
        overflow: "auto",
        background: "#1e2030",
        color: "white",
      }}
    >
      <Title level={4} style={{ marginBottom: 20, color: "white" }}>
        实时监控面板
      </Title>

      {/* 核心统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 20 }}>
        <Col span={12}>
          <Card style={{ background: "#25273b", border: "none" }}>
            {/* 修复：替换 valueStyle 为 styles.content */}
            <Statistic
              title="智能体总数"
              value={totalAgents}
              prefix={<UserOutlined />}
              styles={{
                content: {
                  color: "#8b5cf6",
                },
              }}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card style={{ background: "#25273b", border: "none" }}>
            {/* 修复：替换 valueStyle 为 styles.content */}
            <Statistic
              title="执行成功率"
              value={successRate.toFixed(1)}
              suffix="%"
              styles={{
                content: {
                  color: successRate > 80 ? "#10b981" : "#f59e0b",
                },
              }}
            />
            <Progress
              percent={successRate}
              size="small"
              style={{ marginTop: 10 }}
            />
          </Card>
        </Col>
      </Row>

      {/* 智能体状态卡片 */}
      <Card
        title="智能体状态"
        style={{ background: "#25273b", border: "none", marginBottom: 20 }}
      >
        {/* 修复：替换 direction 为 orientation */}
        <Space orientation="vertical" size={8} style={{ display: "flex" }}>
          {agents.map((agent) => (
            <div
              key={agent.id}
              style={{
                background: "#1e2030",
                borderRadius: 8,
                padding: 12,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Space>
                <Text>{agent.name}</Text>
                <Tag
                  color={
                    agent.status === "idle"
                      ? "blue"
                      : agent.status === "executing"
                        ? "orange"
                        : agent.status === "success"
                          ? "green"
                          : "red"
                  }
                >
                  {agent.status === "idle"
                    ? "空闲"
                    : agent.status === "executing"
                      ? "执行中"
                      : agent.status === "success"
                        ? "执行成功"
                        : "执行失败"}
                </Tag>
              </Space>
              <Text type="secondary">
                {agent.type === "worker"
                  ? "执行型"
                  : agent.type === "advisor"
                    ? "顾问型"
                    : "监督型"}
              </Text>
            </div>
          ))}
        </Space>
      </Card>

      {/* 当前执行任务监控 */}
      {isExecuting && currentExecution && (
        <Card
          title="当前执行任务"
          extra={<Tag color="processing">执行中</Tag>}
          style={{ background: "#25273b", border: "none" }}
        >
          {/* 修复：替换 direction 为 orientation */}
          <Space orientation="vertical" size="large" style={{ width: "100%" }}>
            <div>
              <Text strong>任务名称：</Text> {currentExecution.taskName}
            </div>
            <div>
              <Text strong>执行ID：</Text> {currentExecution.id}
            </div>
            <div>
              <Text strong>开始时间：</Text>{" "}
              {new Date(currentExecution.startTime).toLocaleString()}
            </div>
            <div>
              <Text strong>已执行节点：</Text>{" "}
              {Object.keys(currentExecution.nodeResults || {}).length} 个
            </div>
            <Progress
              percent={
                (Object.keys(currentExecution.nodeResults || {}).length /
                  (currentExecution.contextSnapshot?.variables?.totalNodes ||
                    1)) *
                100
              }
              status="active"
            />
          </Space>
        </Card>
      )}

      {/* 执行统计 */}
      <Card
        title="执行统计"
        style={{ background: "#25273b", border: "none", marginTop: 20 }}
      >
        <Row gutter={16}>
          <Col span={8}>
            {/* 修复：替换 valueStyle 为 styles.content */}
            <Statistic
              title="总执行次数"
              value={totalExecutions}
              prefix={<ClockCircleOutlined />}
              styles={{
                content: {
                  color: "#60a5fa",
                },
              }}
            />
          </Col>
          <Col span={8}>
            {/* 修复：替换 valueStyle 为 styles.content */}
            <Statistic
              title="成功次数"
              value={successExecutions}
              prefix={<CheckCircleOutlined />}
              styles={{
                content: {
                  color: "#10b981",
                },
              }}
            />
          </Col>
          <Col span={8}>
            {/* 修复：替换 valueStyle 为 styles.content */}
            <Statistic
              title="失败次数"
              value={failedExecutions}
              prefix={<AlertOutlined />}
              styles={{
                content: {
                  color: "#ef4444",
                },
              }}
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default Monitor;
