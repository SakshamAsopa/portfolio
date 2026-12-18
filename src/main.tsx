import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import NotFound from './NotFound.tsx'
import CookieConsent from './CookieConsent.tsx'
import { ThemeProvider } from './ThemeContext.tsx'
import { ViewProvider } from './ViewProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ViewProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <CookieConsent />
      </BrowserRouter>
      </ViewProvider>
    </ThemeProvider>
  </StrictMode>,
)
