import React, { useState, useEffect } from "react";
import {
  Button,
  Space,
  Dropdown,
  Menu,
  message,
  Layout,
  Typography,
  Divider,
  Tag,
  Tabs,
} from "antd";
import {
  PlusOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  SaveOutlined,
  EditOutlined,
  DeleteOutlined,
  MessageOutlined,
  MonitorOutlined,
  HistoryOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import Canvas from "../components/Canvas";
import AgentConfigPanel from "../components/AgentConfigPanel";
import ExecutionHistoryPanel from "../components/ExecutionHistoryPanel";
import Monitor from "../components/Monitor";
import ChatPanel from "../components/ChatPanel";
import FlowGenerator from "../components/FlowGenerator";
import { useTaskStore } from "../store/useTaskStore";
import { useAgentStore } from "../store/useAgentStore";
import { useExecutionHistoryStore } from "../store/useExecutionHistoryStore";
import { startFlow, stopFlow, currentExecutor } from "../engine/FlowExecutor";

const { Header, Sider, Content } = Layout;
const { Text, Title } = Typography;

// 修复：使用 Tabs items 配置替代 TabPane
const tabItems = [
  {
    key: "monitor",
    label: (
      <span>
        <MonitorOutlined /> 监控面板
      </span>
    ),
    children: <Monitor />,
  },
  {
    key: "history",
    label: (
      <span>
        <HistoryOutlined /> 执行历史
      </span>
    ),
    children: <ExecutionHistoryPanel taskId={null} />, // 后续动态更新
  },
  {
    key: "chat",
    label: (
      <span>
        <MessageOutlined /> 智能体对话
      </span>
    ),
    children: <ChatPanel />,
  },
];

const Home: React.FC = () => {
  // 模态框状态
  const [configVisible, setConfigVisible] = useState(false);
  const [flowGenVisible, setFlowGenVisible] = useState(false);
  const [editAgentId, setEditAgentId] = useState<string | null>(null);
  const [executing, setExecuting] = useState(false);
  const [activeTab, setActiveTab] = useState("monitor");
  const [tabItemsWithTask, setTabItemsWithTask] = useState(tabItems);

  // 状态管理
  const {
    tasks,
    currentTask,
    setCurrentTask,
    addTask,
    deleteTask,
    loadTasks,
    saveTasks,
  } = useTaskStore();
  const {
    agents,
    selectedAgentId,
    setSelectedAgentId,
    addAgentToCanvas,
    loadAgents,
    saveAgents,
  } = useAgentStore();
  const { loadHistory } = useExecutionHistoryStore();

  // 初始化加载数据
  useEffect(() => {
    loadTasks();
    loadAgents();
    loadHistory();
  }, []);

  // 监听执行状态
  useEffect(() => {
    setExecuting(!!currentExecutor);
  }, [currentExecutor]);

  // 监听当前任务变化，更新 tabs
  useEffect(() => {
    setTabItemsWithTask([
      ...tabItems.slice(0, 1),
      {
        key: "history",
        label: (
          <span>
            <HistoryOutlined /> 执行历史
          </span>
        ),
        children: <ExecutionHistoryPanel taskId={currentTask?.id || null} />,
      },
      ...tabItems.slice(2),
    ]);
  }, [currentTask]);

  // 智能体管理
  const handleAddAgent = () => {
    setEditAgentId(null);
    setConfigVisible(true);
  };

  const handleEditAgent = (id: string) => {
    setEditAgentId(id);
    setConfigVisible(true);
  };

  const handleAddToCanvas = (agentId: string) => {
    const agent = agents.find((a) => a.id === agentId);
    if (agent) addAgentToCanvas(agent);
    message.success(`已将【${agent.name}】添加到画布`);
  };

  // 流程执行控制
  const handleStartFlow = async () => {
    if (!currentTask) return message.error("请选择任务");

    const nodeCount = agents.length;
    if (nodeCount === 0)
      return message.warning("画布中暂无节点，建议先添加节点再执行");

    setExecuting(true);
    try {
      const res = await startFlow();
      if (res.success) {
        message.success("流程执行成功！");
      } else {
        message.error(`执行失败：${res.error || "未知错误"}`);
      }
    } catch (err) {
      message.error(`执行异常：${(err as Error).message}`);
    } finally {
      setExecuting(false);
    }
  };

  // 菜单配置
  const taskMenu = (
    <Menu
      items={tasks.map((t) => ({
        key: t.id,
        label: t.name,
        onClick: () => setCurrentTask(t),
      }))}
    />
  );

  const agentMenu = (
    <Menu>
      {agents.map((a) => (
        <Menu.Item key={a.id}>
          {/* 修复：替换 direction 为 orientation */}
          <Space orientation="horizontal">
            <span>{a.name}</span>
            <Button size="small" onClick={() => handleEditAgent(a.id)}>
              编辑
            </Button>
            <Button size="small" onClick={() => handleAddToCanvas(a.id)}>
              添加到画布
            </Button>
          </Space>
        </Menu.Item>
      ))}
      <Menu.Item key="add" onClick={handleAddAgent}>
        <PlusOutlined /> 新增智能体
      </Menu.Item>
    </Menu>
  );

  return (
    <Layout style={{ height: "100vh" }}>
      {/* 顶部导航栏 */}
      <Header
        style={{
          background: "#161821",
          padding: "0 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #25273b",
        }}
      >
        <div
          style={{
            color: "white",
            fontSize: 18,
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <FileTextOutlined />
          <span>智能体协作平台</span>
        </div>

        {/* 修复：替换 direction 为 orientation */}
        <Space orientation="horizontal" size="middle">
          {/* 任务管理 */}
          {/* 修复：替换 placement bottomCenter 为 bottom */}
          <Space orientation="horizontal">
            <Dropdown overlay={taskMenu} placement="bottom">
              <Button
                style={{
                  background: "#25273b",
                  borderColor: "#4b5563",
                  color: "white",
                }}
              >
                {currentTask?.name || "选择任务"}
              </Button>
            </Dropdown>
            <Button
              onClick={() =>
                addTask({ name: "新任务", desc: "", status: "draft" })
              }
              icon={<PlusOutlined />}
              style={{ background: "#3b82f6", borderColor: "#3b82f6" }}
            >
              新建任务
            </Button>
            <Button
              danger
              onClick={() => {
                if (currentTask) {
                  deleteTask(currentTask.id);
                  message.success(`已删除任务【${currentTask.name}】`);
                }
              }}
              icon={<DeleteOutlined />}
              disabled={!currentTask}
            >
              删除任务
            </Button>
          </Space>

          {/* 智能体管理 */}
          {/* 修复：替换 placement bottomCenter 为 bottom */}
          <Space orientation="horizontal">
            <Dropdown overlay={agentMenu} placement="bottom">
              <Button
                style={{
                  background: "#25273b",
                  borderColor: "#4b5563",
                  color: "white",
                }}
              >
                智能体管理
              </Button>
            </Dropdown>
            <Button
              onClick={handleAddAgent}
              icon={<EditOutlined />}
              style={{ background: "#8b5cf6", borderColor: "#8b5cf6" }}
            >
              新增智能体
            </Button>
          </Space>

          {/* 流程操作 */}
          <Space orientation="horizontal">
            <Button
              onClick={() => setFlowGenVisible(true)}
              icon={<FileTextOutlined />}
              style={{ background: "#10b981", borderColor: "#10b981" }}
            >
              生成流程
            </Button>
            <Button
              type="primary"
              onClick={handleStartFlow}
              disabled={executing || !currentTask}
              icon={<PlayCircleOutlined />}
              loading={executing}
            >
              启动流程
            </Button>
            <Button
              danger
              onClick={stopFlow}
              disabled={!executing}
              icon={<PauseCircleOutlined />}
            >
              终止流程
            </Button>
          </Space>

          {/* 保存按钮 */}
          <Button
            onClick={() => {
              saveTasks();
              saveAgents();
              message.success("所有数据已保存到本地");
            }}
            icon={<SaveOutlined />}
            style={{
              background: "#25273b",
              borderColor: "#4b5563",
              color: "white",
            }}
          >
            保存数据
          </Button>
        </Space>
      </Header>

      {/* 主内容区 */}
      <Layout style={{ flex: 1 }}>
        {/* 左侧智能体列表 */}
        <Sider
          width={260}
          style={{
            background: "#1e2030",
            color: "white",
            borderRight: "1px solid #25273b",
          }}
        >
          <div style={{ padding: 16, height: "100%", overflow: "auto" }}>
            <Title level={5} style={{ margin: 0, color: "white" }}>
              智能体列表
            </Title>
            <Divider style={{ margin: "8px 0", background: "#4b5563" }} />

            {/* 智能体列表 */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {agents.length === 0 ? (
                <div
                  style={{ padding: 16, textAlign: "center", color: "#9ca3af" }}
                >
                  <Text>暂无智能体，点击上方按钮创建</Text>
                </div>
              ) : (
                agents.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => setSelectedAgentId(a.id)}
                    style={{
                      background:
                        selectedAgentId === a.id ? "#3b82f6" : "transparent",
                      padding: 12,
                      borderRadius: 8,
                      cursor: "pointer",
                      border: "1px solid #4b5563",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      if (selectedAgentId !== a.id) {
                        (e.currentTarget as HTMLElement).style.background =
                          "#25273b";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (selectedAgentId !== a.id) {
                        (e.currentTarget as HTMLElement).style.background =
                          "transparent";
                      }
                    }}
                  >
                    {/* 修复：替换 direction 为 orientation */}
                    <Space orientation="vertical" size="small">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Text strong>{a.name}</Text>
                        <Tag
                          color={
                            a.status === "idle"
                              ? "blue"
                              : a.status === "executing"
                                ? "orange"
                                : a.status === "success"
                                  ? "green"
                                  : "red"
                          }
                          size="small"
                        >
                          {a.status === "idle"
                            ? "空闲"
                            : a.status === "executing"
                              ? "执行中"
                              : a.status === "success"
                                ? "成功"
                                : "失败"}
                        </Tag>
                      </div>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {a.type === "worker"
                          ? "执行型"
                          : a.type === "advisor"
                            ? "顾问型"
                            : "监督型"}
                      </Text>
                      <div style={{ display: "flex", gap: 4 }}>
                        <Button
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditAgent(a.id);
                          }}
                          style={{ flex: 1, padding: 0 }}
                        >
                          编辑
                        </Button>
                        <Button
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCanvas(a.id);
                          }}
                          style={{ flex: 1, padding: 0 }}
                        >
                          添加到画布
                        </Button>
                      </div>
                    </Space>
                  </div>
                ))
              )}
            </div>
          </div>
        </Sider>

        {/* 中间画布区域 */}
        <Content style={{ background: "#0f1117", flex: 1 }}>
          <Canvas />
        </Content>

        {/* 右侧面板 */}
        <Sider
          width={400}
          style={{
            background: "#1e2030",
            color: "white",
            borderLeft: "1px solid #25273b",
          }}
        >
          {/* 修复：移除 tabStyle，使用 items 配置 */}
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            style={{ height: "100%" }}
            tabBarStyle={{
              background: "#1e2030",
              borderBottom: "1px solid #25273b",
            }}
            items={tabItemsWithTask}
          />
        </Sider>
      </Layout>

      {/* 模态框 */}
      <AgentConfigPanel
        visible={configVisible}
        agentId={editAgentId}
        onCancel={() => setConfigVisible(false)}
      />

      <FlowGenerator
        visible={flowGenVisible}
        onCancel={() => setFlowGenVisible(false)}
      />
    </Layout>
  );
};

export default Home;
