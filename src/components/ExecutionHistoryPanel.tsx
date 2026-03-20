import React from "react";
import { Table, Card, Typography, Tag, Space } from "antd";
import { useExecutionHistoryStore } from "../store/useExecutionHistoryStore";

const { Title, Text } = Typography;

interface Props {
  taskId: string | null;
}

const ExecutionHistoryPanel: React.FC<Props> = ({ taskId }) => {
  const { records } = useExecutionHistoryStore();

  const filteredRecords = taskId
    ? records.filter((r) => r.taskId === taskId)
    : records;

  const columns = [
    {
      title: "执行ID",
      dataIndex: "id",
      key: "id",
      // 固定合理宽度
      width: 100,
      ellipsis: true,
    },
    {
      title: "任务名称",
      dataIndex: "taskName",
      key: "taskName",
      width: 160,
      ellipsis: true,
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status: string) => {
        const color =
          status === "success"
            ? "green"
            : status === "failed"
              ? "red"
              : status === "running"
                ? "orange"
                : "gray";
        return <Tag color={color}>{status}</Tag>;
      },
    },
    {
      title: "开始时间",
      dataIndex: "startTime",
      key: "startTime",
      width: 180,
      render: (t: number) => new Date(t).toLocaleString(),
    },
    {
      title: "耗时(ms)",
      dataIndex: "duration",
      key: "duration",
      width: 100,
      align: "right",
    },
    {
      title: "结果",
      dataIndex: "summary",
      key: "summary",
      // 弹性占满剩余空间，自动换行
      flex: 1,
      ellipsis: false,
    },
  ];

  return (
    <div
      style={{
        padding: 16,
        height: "100%",
        overflow: "auto",
        background: "#1e2030",
      }}
    >
      <Card
        title={<Text style={{ color: "#fff" }}>执行历史</Text>}
        style={{
          background: "#25273b",
          border: "none",
          minHeight: "100%",
        }}
      >
        <Table
          rowKey="id"
          dataSource={filteredRecords}
          columns={columns}
          pagination={{
            pageSize: 7,
            hideOnSinglePage: true,
          }}
          scroll={{ x: "max-content" }}
          style={{
            background: "#1e2030",
          }}
          // 关键：让表格自动布局，不挤压
          tableLayout="fixed"
        />
      </Card>
    </div>
  );
};

export default ExecutionHistoryPanel;
