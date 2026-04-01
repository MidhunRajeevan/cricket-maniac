import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { isLoggedIn, isAdmin } from './store/authStore';

// Auth
import LoginPage from './pages/auth/LoginPage';

// Dashboard
import DashboardPage from './pages/dashboard/DashboardPage';

// Members
import MembersPage from './pages/members/MembersPage';
import MemberDetailPage from './pages/members/MemberDetailPage';
import PendingApprovalsPage from './pages/members/PendingApprovalsPage';

// Teams
import TeamsPage from './pages/teams/TeamsPage';
import TeamDetailPage from './pages/teams/TeamDetailPage';

// Matches
import MatchesPage from './pages/matches/MatchesPage';
import CreateMatchPage from './pages/matches/CreateMatchPage';
import LiveScoringPage from './pages/matches/LiveScoringPage';

// Bidding
import AuctionPage from './pages/bidding/AuctionPage';
import LiveAuctionPage from './pages/bidding/LiveAuctionPage';

// Payments
import PaymentsPage from './pages/payments/PaymentsPage';
import DuesManagementPage from './pages/payments/DuesManagementPage';
import FinancialReportPage from './pages/payments/FinancialReportPage';

// Tournaments
import TournamentsPage from './pages/tournaments/TournamentsPage';
import CreateTournamentPage from './pages/tournaments/CreateTournamentPage';
import TournamentDetailPage from './pages/tournaments/TournamentDetailPage';

// Events
import EventsPage from './pages/events/EventsPage';
import CreateEventPage from './pages/events/CreateEventPage';
import EventAttendancePage from './pages/events/EventAttendancePage';

// Charity
import CharityPage from './pages/charity/CharityPage';
import CauseDetailPage from './pages/charity/CauseDetailPage';

function ProtectedRoute({ children }) {
  if (!isLoggedIn() || !isAdmin()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicRoute({ children }) {
  if (isLoggedIn() && isAdmin()) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { fontSize: '14px' },
          success: { iconTheme: { primary: '#1B5E20', secondary: '#fff' } },
        }}
      />
      <Routes>
        {/* Public */}
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />

        {/* Protected */}
        <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />

        <Route path="/members" element={<ProtectedRoute><MembersPage /></ProtectedRoute>} />
        <Route path="/members/pending" element={<ProtectedRoute><PendingApprovalsPage /></ProtectedRoute>} />
        <Route path="/members/:id" element={<ProtectedRoute><MemberDetailPage /></ProtectedRoute>} />

        <Route path="/teams" element={<ProtectedRoute><TeamsPage /></ProtectedRoute>} />
        <Route path="/teams/:id" element={<ProtectedRoute><TeamDetailPage /></ProtectedRoute>} />

        <Route path="/matches" element={<ProtectedRoute><MatchesPage /></ProtectedRoute>} />
        <Route path="/matches/create" element={<ProtectedRoute><CreateMatchPage /></ProtectedRoute>} />
        <Route path="/matches/:id/score" element={<ProtectedRoute><LiveScoringPage /></ProtectedRoute>} />

        <Route path="/bidding" element={<ProtectedRoute><AuctionPage /></ProtectedRoute>} />
        <Route path="/bidding/live/:id" element={<ProtectedRoute><LiveAuctionPage /></ProtectedRoute>} />

        <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
        <Route path="/payments/dues" element={<ProtectedRoute><DuesManagementPage /></ProtectedRoute>} />
        <Route path="/payments/report" element={<ProtectedRoute><FinancialReportPage /></ProtectedRoute>} />

        <Route path="/tournaments" element={<ProtectedRoute><TournamentsPage /></ProtectedRoute>} />
        <Route path="/tournaments/create" element={<ProtectedRoute><CreateTournamentPage /></ProtectedRoute>} />
        <Route path="/tournaments/:id" element={<ProtectedRoute><TournamentDetailPage /></ProtectedRoute>} />

        <Route path="/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
        <Route path="/events/create" element={<ProtectedRoute><CreateEventPage /></ProtectedRoute>} />
        <Route path="/events/:id/attendance" element={<ProtectedRoute><EventAttendancePage /></ProtectedRoute>} />

        <Route path="/charity" element={<ProtectedRoute><CharityPage /></ProtectedRoute>} />
        <Route path="/charity/:id" element={<ProtectedRoute><CauseDetailPage /></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
