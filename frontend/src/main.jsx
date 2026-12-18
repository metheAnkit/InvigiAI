import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { SocketProvider } from './context/SocketContext'
import { MonitoringProvider } from './context/MonitoringContext'

if (typeof window !== 'undefined' && typeof window.global === 'undefined') {
  window.global = window
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <SocketProvider>
        <MonitoringProvider>
          <App />
        </MonitoringProvider>
      </SocketProvider>
    </BrowserRouter>
  </React.StrictMode>
)
