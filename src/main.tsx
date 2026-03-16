import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { ConfigProvider, theme } from 'antd'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* 配置 Ant Design 深色主题 */}
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: '#3b82f6', // 科技蓝主色调
          borderRadius: 8,
          colorBgContainer: '#1e2030', // 容器背景色
          colorBgBase: '#0f1117', // 页面背景色
        },
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>,
)