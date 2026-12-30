import { Component, Suspense, lazy } from 'react';
import type { ReactNode } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { he } from './i18n/he';

const HomePage = lazy(() => import('./pages/HomePage'));
const ReviewListPage = lazy(() => import('./pages/ReviewListPage'));
const ReviewModePage = lazy(() => import('./pages/ReviewModePage'));
const QuizPlayerPage = lazy(() => import('./pages/QuizPlayerPage'));
const PrintPage = lazy(() => import('./pages/PrintPage'));
const ExamsListPage = lazy(() => import('./pages/ExamsListPage'));
const ExamStartPage = lazy(() => import('./pages/ExamStartPage'));
const GamesHubPage = lazy(() => import('./pages/GamesHubPage'));
const GamePage = lazy(() => import('./pages/GamePage'));
const GamePrintPage = lazy(() => import('./pages/GamePrintPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AuthConfirmPage = lazy(() => import('./pages/AuthConfirmPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const VideosListPage = lazy(() => import('./pages/VideosListPage'));
const VideoPage = lazy(() => import('./pages/VideoPage'));
const VideoPrintPage = lazy(() => import('./pages/VideoPrintPage'));
const DailyPage = lazy(() => import('./pages/DailyPage'));
const ParentsPage = lazy(() => import('./pages/ParentsPage'));
const ReportsGuidePage = lazy(() => import('./pages/ReportsGuidePage'));
const DressUpPage = lazy(() => import('./pages/DressUpPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="card" style={{ margin: 24 }}>
          <h1>{he.common.errorTitle}</h1>
          <p>{he.validation.loadSection}</p>
          <p>{he.common.errorBody}</p>
          <button type="button" className="button primary" onClick={() => window.location.reload()}>
            {he.validation.reload}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function LoadingFallback() {
  return (
    <div className="card" role="status" aria-live="polite">
      <p>{he.common.loading}</p>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ErrorBoundary>
        <Routes>
          <Route element={<Layout />}>
            <Route
              index
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <HomePage />
                </Suspense>
              }
            />
            <Route
              path="/review"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <ReviewListPage />
                </Suspense>
              }
            />
            <Route
              path="/review/:id"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <ReviewModePage />
                </Suspense>
              }
            />
            <Route
              path="/review/:id/computer"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <QuizPlayerPage />
                </Suspense>
              }
            />
            <Route
              path="/review/:id/print"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <PrintPage />
                </Suspense>
              }
            />
            <Route
              path="/exams"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <ExamsListPage />
                </Suspense>
              }
            />
            <Route
              path="/exams/:id"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <ExamStartPage />
                </Suspense>
              }
            />
            <Route
              path="/exams/:id/computer"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <QuizPlayerPage />
                </Suspense>
              }
            />
            <Route
              path="/exams/:id/print"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <PrintPage />
                </Suspense>
              }
            />
            <Route
              path="/games"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <GamesHubPage />
                </Suspense>
              }
            />
            <Route
              path="/games/print"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <GamePrintPage />
                </Suspense>
              }
            />
            <Route
              path="/games/:gameId"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <GamePage />
                </Suspense>
              }
            />
            <Route
              path="/videos"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <VideosListPage />
                </Suspense>
              }
            />
            <Route
              path="/videos/:id"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <VideoPage />
                </Suspense>
              }
            />
            <Route
              path="/videos/:id/print"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <VideoPrintPage />
                </Suspense>
              }
            />
            <Route
              path="/daily"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <DailyPage />
                </Suspense>
              }
            />
            <Route
              path="/reports"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <ReportsGuidePage />
                </Suspense>
              }
            />
            <Route
              path="/dressup"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <DressUpPage />
                </Suspense>
              }
            />
            <Route
              path="/parents"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <ParentsPage />
                </Suspense>
              }
            />
            <Route
              path="/auth/confirm"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <AuthConfirmPage />
                </Suspense>
              }
            />
            <Route
              path="/privacy"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <PrivacyPage />
                </Suspense>
              }
            />
            <Route
              path="/settings"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <SettingsPage />
                </Suspense>
              }
            />
            <Route
              path="*"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <NotFoundPage />
                </Suspense>
              }
            />
          </Route>
        </Routes>
      </ErrorBoundary>
    </HashRouter>
  );
}
