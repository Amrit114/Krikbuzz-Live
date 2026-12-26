import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import Home from './pages/Home';
import MatchCentre from './pages/MatchCentre';
import AiReviewStudio from './pages/AiReviewStudio';
import PredictionsPage from './pages/PredictionsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Signup from './pages/Signup';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/matches/:matchKey" element={<MatchCentre />} />
            <Route path="/ai-review" element={<AiReviewStudio />} />
            <Route path="/predictions" element={<PredictionsPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="border-t border-slate-800/70 bg-slate-950/60 py-5 text-center text-xs text-slate-500">
          Krikbuzz Live · Real-Time Cricket Intelligence · PostgreSQL Source of Truth · Synchronized WebSocket Replay · AI Review &amp; History Studio
        </footer>
      </div>
    </BrowserRouter>
  );
}
