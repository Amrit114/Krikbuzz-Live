import React, { Suspense, lazy } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import LoadingState from './components/ui/LoadingState';

const Home = lazy(() => import('./pages/Home'));
const LiveMatchesPage = lazy(() => import('./pages/LiveMatchesPage'));
const MatchCentre = lazy(() => import('./pages/MatchCentre'));
const AiReviewStudio = lazy(() => import('./pages/AiReviewStudio'));
const PredictionsPage = lazy(() => import('./pages/PredictionsPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const CommunityChatPage = lazy(() => import('./pages/CommunityChatPage'));
const MatchHistoryPage = lazy(() => import('./pages/MatchHistoryPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const ArenaPage = lazy(() => import('./pages/ArenaPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));

function RouteLoader() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <LoadingState rows={3} label="Loading page…" />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <AppShell>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/live" element={<LiveMatchesPage />} />
            <Route path="/matches/:matchKey" element={<MatchCentre />} />
            <Route path="/predictions" element={<PredictionsPage />} />
            <Route path="/arena" element={<ArenaPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/chat" element={<CommunityChatPage />} />
            <Route path="/history" element={<MatchHistoryPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/ai-review" element={<AiReviewStudio />} />
            <Route path="/ai-analyst" element={<AiReviewStudio />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
    </BrowserRouter>
    </MotionConfig>
  );
}
