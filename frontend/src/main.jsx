import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './login.css'
import { AppProvider } from './state/AppContext'
import { AuthProvider } from './state/AuthContext'
import { ErrorProvider } from './state/ErrorContext'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorProvider>
      <AuthProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </AuthProvider>
    </ErrorProvider>
  </React.StrictMode>
)
