import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { Home } from './pages/Home'
import { Showcase } from './pages/Showcase'
import { Demo } from './pages/Demo'
import { ErrorBoundary, SafeContentScreen, installGlobalErrorHandlers } from './components/ErrorBoundary'
import { UpdatePrompt } from './components/UpdatePrompt'
import { ScreenShell } from './components/ui'
import './styles/tokens.css'
import './styles/app.css'

const StyleGuide = lazy(() => import('./pages/StyleGuide').then((m) => ({ default: m.StyleGuide })))
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })))
const Mentor = lazy(() => import('./pages/Mentor').then((m) => ({ default: m.Mentor })))
const MentorPanel = lazy(() => import('./pages/MentorPanel').then((m) => ({ default: m.MentorPanel })))
const Yonetim = lazy(() => import('./pages/Yonetim').then((m) => ({ default: m.Yonetim })))

installGlobalErrorHandlers()

const route = (element: React.ReactNode) => (
  <ErrorBoundary>
    <Suspense
      fallback={
        <div className="phone-stage">
          <div className="phone">
            <ScreenShell>
              <p className="muted">Yükleniyor...</p>
            </ScreenShell>
          </div>
        </div>
      }
    >
      {element}
    </Suspense>
  </ErrorBoundary>
)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter>
          <UpdatePrompt />
          <Routes>
            <Route path="/" element={route(new URLSearchParams(window.location.search).get('vitrin') ? <Showcase /> : <Home />)} />
            <Route path="/giris" element={route(<Home />)} />
            <Route path="/demo" element={route(new URLSearchParams(window.location.search).get('vitrin') === '1' ? <Showcase /> : <Demo />)} />
            <Route path="/demo/yedek" element={route(<Demo forceOffline />)} />
            <Route path="/demo/stil" element={route(<StyleGuide />)} />
            <Route path="/demo/hakkinda" element={route(<About />)} />
            <Route path="/mentor" element={route(<Mentor />)} />
            <Route path="/mentor/iste" element={<Navigate to="/demo" replace />} />
            <Route path="/mentor-panel" element={route(<MentorPanel />)} />
            <Route path="/yonetim" element={route(<Yonetim />)} />
            <Route path="*" element={route(<SafeContentScreen />)} />
          </Routes>
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  </React.StrictMode>,
)
