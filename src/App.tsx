import { ConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import ChatInterface from './components/ChatInterface'
import './App.css'

function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#10a37f',
          borderRadius: 8,
        },
      }}
    >
      <div className="app">
        <ChatInterface />
      </div>
    </ConfigProvider>
  )
}

export default App
