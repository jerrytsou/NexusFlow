import React, { useRef } from "react";
import { ConfigProvider, message, MessageInstance } from "antd";
import zhCN from "antd/locale/zh_CN";
import Home from "./pages/Home";
import "./index.css";

const App: React.FC = () => {
  // 修复：使用 useRef 创建 message 实例
  const messageApi = useRef<MessageInstance>(message);

  // 配置全局 Message
  React.useEffect(() => {
    messageApi.current = message;
    message.config({
      maxCount: 3,
      duration: 2,
      prefixCls: "ant-message",
    });
  }, []);

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: "#3b82f6",
          colorSuccess: "#10b981",
          colorWarning: "#f59e0b",
          colorError: "#ef4444",
          colorInfo: "#60a5fa",
          fontFamily: "Inter, system-ui, -apple-system, sans-serif",
          colorBgContainer: "#1e2030",
          colorText: "#e5e7eb",
          colorTextSecondary: "#9ca3af",
        },
        components: {
          Layout: {
            headerBg: "#161821",
            siderBg: "#1e2030",
            contentBg: "#0f1117",
          },
          Card: {
            bgColor: "#25273b",
            headerBg: "#25273b",
          },
          Button: {
            defaultBg: "#25273b",
            defaultBorder: "#4b5563",
            defaultColor: "#e5e7eb",
          },
        },
      }}
    >
      <Home />
    </ConfigProvider>
  );
};

export default App;
