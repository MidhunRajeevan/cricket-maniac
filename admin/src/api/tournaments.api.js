import api from './api';

export const getAllTournaments = (params) =>
  api.get('/tournaments', { params });

export const getTournamentById = (id) =>
  api.get(`/tournaments/${id}`);

export const getTournamentSummary = (id) =>
  api.get(`/tournaments/${id}/summary`);

export const createTournament = (data) =>
  api.post('/tournaments', data);

export const publishTournament = (id) =>
  api.post(`/tournaments/${id}/publish`);

export const approveTeam = (tournId, teamId) =>
  api.post(`/tournaments/${tournId}/teams/${teamId}/approve`);

export const rejectTeam = (tournId, teamId) =>
  api.post(`/tournaments/${tournId}/teams/${teamId}/reject`);

export const generateFixtures = (id, data) =>
  api.post(`/tournaments/${id}/fixtures/generate`, data);

export const addSponsor = (id, data) =>
  api.post(`/tournaments/${id}/sponsors`, data);

// Tournament players & stats
export const addTournamentPlayers = (teamId, players) =>
  api.post(`/tournaments/teams/${teamId}/players`, { players });

export const getTournamentTeamPlayers = (teamId) =>
  api.get(`/tournaments/teams/${teamId}/players`);

export const recordTournamentPlayerStats = (fixtureId, playerStats) =>
  api.post(`/tournaments/fixtures/${fixtureId}/stats`, { playerStats });

export const getFixtureScorecard = (fixtureId) =>
  api.get(`/tournaments/fixtures/${fixtureId}/scorecard`);
