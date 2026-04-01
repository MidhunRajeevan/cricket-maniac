import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Modal, Alert,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { updateScore, recordResult } from '../../api/admin.api';
import { getAllMembers } from '../../api/admin.api';
import { connectSocket, disconnectSocket } from '../../api/socket';

export default function LiveScoringScreen({ route, navigation }) {
  const { match } = route.params;

  const [battingTeamId, setBattingTeamId] = useState(match.team_a_id);
  const [scoreA, setScoreA] = useState({ runs: 0, wickets: 0, overs: '0.0' });
  const [scoreB, setScoreB] = useState({ runs: 0, wickets: 0, overs: '0.0' });
  const [runsInput, setRunsInput] = useState('');
  const [wicketsInput, setWicketsInput] = useState('');
  const [oversInput, setOversInput] = useState('');
  const [updating, setUpdating] = useState(false);
  const [resultModal, setResultModal] = useState(false);
  const [resultWinner, setResultWinner] = useState(null);
  const [motm, setMotm] = useState(null);
  const [members, setMembers] = useState([]);
  const [submittingResult, setSubmittingResult] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // Connect socket for real-time updates
    connectSocket().then(socket => {
      socketRef.current = socket;
      socket.emit('match:join', match.id);
      socket.on('match:score_updated', (data) => {
        if (data.team_id === match.team_a_id) setScoreA({ runs: data.runs, wickets: data.wickets, overs: data.overs });
        else setScoreB({ runs: data.runs, wickets: data.wickets, overs: data.overs });
      });
    }).catch(() => {});

    getAllMembers({ status: 'active', limit: 100 }).then(res => {
      setMembers(res.data.data?.members || res.data.data || []);
    }).catch(() => {});

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('match:leave', match.id);
        disconnectSocket();
      }
    };
  }, []);

  const currentScore = battingTeamId === match.team_a_id ? scoreA : scoreB;
  const battingTeamName = battingTeamId === match.team_a_id ? match.team_a_name : match.team_b_name;
  const fieldingTeamName = battingTeamId === match.team_a_id ? match.team_b_name : match.team_a_name;

  const handleUpdateScore = async () => {
    if (!runsInput && !wicketsInput && !oversInput) {
      return Toast.show({ type: 'error', text1: 'Enter score details' });
    }
    setUpdating(true);
    try {
      await updateScore(match.id, {
        team_id: battingTeamId,
        runs: parseInt(runsInput) || currentScore.runs,
        wickets: parseInt(wicketsInput) || currentScore.wickets,
        overs: oversInput || currentScore.overs,
      });
      const newScore = {
        runs: parseInt(runsInput) || currentScore.runs,
        wickets: parseInt(wicketsInput) || currentScore.wickets,
        overs: oversInput || currentScore.overs,
      };
      if (battingTeamId === match.team_a_id) setScoreA(newScore);
      else setScoreB(newScore);
      setRunsInput('');
      setWicketsInput('');
      setOversInput('');
      Toast.show({ type: 'success', text1: 'Score updated' });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to update score' });
    } finally {
      setUpdating(false);
    }
  };

  const handleRecordResult = async () => {
    if (!resultWinner) return Toast.show({ type: 'error', text1: 'Select a winner' });
    setSubmittingResult(true);
    try {
      await recordResult(match.id, {
        winner_team_id: resultWinner === 'draw' ? null : resultWinner,
        is_draw: resultWinner === 'draw',
        man_of_the_match_id: motm,
        team_a_runs: scoreA.runs,
        team_a_wickets: scoreA.wickets,
        team_a_overs: scoreA.overs,
        team_b_runs: scoreB.runs,
        team_b_wickets: scoreB.wickets,
        team_b_overs: scoreB.overs,
      });
      Toast.show({ type: 'success', text1: 'Result recorded!' });
      setResultModal(false);
      navigation.goBack();
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to record result' });
    } finally {
      setSubmittingResult(false);
    }
  };

  const ScoreDisplay = ({ teamName, score, isBatting }) => (
    <View style={[styles.scoreBlock, isBatting && styles.scoreBlockActive]}>
      <Text style={styles.scoreTeamName}>{teamName}</Text>
      <Text style={styles.scoreMain}>{score.runs}/{score.wickets}</Text>
      <Text style={styles.scoreOvers}>({score.overs} ov)</Text>
      {isBatting && <Text style={styles.battingLabel}>BATTING</Text>}
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Match Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{match.title}</Text>
        <Text style={styles.headerSub}>Live Scoring</Text>
      </View>

      {/* Score Display */}
      <View style={styles.scoreRow}>
        <ScoreDisplay teamName={match.team_a_name} score={scoreA} isBatting={battingTeamId === match.team_a_id} />
        <Text style={styles.vsText}>vs</Text>
        <ScoreDisplay teamName={match.team_b_name} score={scoreB} isBatting={battingTeamId === match.team_b_id} />
      </View>

      {/* Team Selector */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Batting Team</Text>
        <View style={styles.teamRow}>
          {[{ id: match.team_a_id, name: match.team_a_name }, { id: match.team_b_id, name: match.team_b_name }].map(t => (
            <TouchableOpacity
              key={t.id}
              style={[styles.teamBtn, battingTeamId === t.id && styles.teamBtnActive]}
              onPress={() => setBattingTeamId(t.id)}
            >
              <Text style={[styles.teamBtnText, battingTeamId === t.id && styles.teamBtnTextActive]}>{t.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {/* Score Input */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Update Score for {battingTeamName}</Text>
        <View style={styles.inputRow}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Runs</Text>
            <TextInput
              style={styles.scoreInput}
              value={runsInput}
              onChangeText={setRunsInput}
              keyboardType="number-pad"
              placeholder={String(currentScore.runs)}
              placeholderTextColor={colors.textSecondary}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Wickets</Text>
            <TextInput
              style={styles.scoreInput}
              value={wicketsInput}
              onChangeText={setWicketsInput}
              keyboardType="number-pad"
              placeholder={String(currentScore.wickets)}
              placeholderTextColor={colors.textSecondary}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Overs</Text>
            <TextInput
              style={styles.scoreInput}
              value={oversInput}
              onChangeText={setOversInput}
              keyboardType="decimal-pad"
              placeholder={String(currentScore.overs)}
              placeholderTextColor={colors.textSecondary}
            />
          </View>
        </View>
        <Button
          title={updating ? 'Updating...' : 'Update Score'}
          onPress={handleUpdateScore}
          disabled={updating}
        />
      </Card>

      {/* Switch Innings */}
      <TouchableOpacity
        style={styles.switchBtn}
        onPress={() => setBattingTeamId(battingTeamId === match.team_a_id ? match.team_b_id : match.team_a_id)}
      >
        <Text style={styles.switchBtnText}>🔄 Switch Innings</Text>
      </TouchableOpacity>

      {/* Record Result */}
      <TouchableOpacity style={styles.resultBtn} onPress={() => setResultModal(true)}>
        <Text style={styles.resultBtnText}>🏆 Record Result</Text>
      </TouchableOpacity>

      {/* Result Modal */}
      <Modal visible={resultModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalBox}>
            <Text style={styles.modalTitle}>Record Match Result</Text>

            <Text style={styles.modalLabel}>Winner</Text>
            <View style={styles.winnerRow}>
              {[
                { id: match.team_a_id, label: match.team_a_name },
                { id: match.team_b_id, label: match.team_b_name },
                { id: 'draw', label: 'Draw' },
              ].map(w => (
                <TouchableOpacity
                  key={w.id}
                  style={[styles.winnerBtn, resultWinner === w.id && styles.winnerBtnActive]}
                  onPress={() => setResultWinner(w.id)}
                >
                  <Text style={[styles.winnerBtnText, resultWinner === w.id && styles.winnerBtnTextActive]}>{w.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Man of the Match</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.motmScroll}>
              {members.slice(0, 20).map(m => (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.motmBtn, motm === m.id && styles.motmBtnActive]}
                  onPress={() => setMotm(m.id)}
                >
                  <Text style={[styles.motmBtnText, motm === m.id && styles.motmBtnTextActive]}>{m.name?.split(' ')[0]}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalLabel}>Final Scores</Text>
            <View style={styles.finalScores}>
              <Text style={styles.finalScoreText}>{match.team_a_name}: {scoreA.runs}/{scoreA.wickets} ({scoreA.overs} ov)</Text>
              <Text style={styles.finalScoreText}>{match.team_b_name}: {scoreB.runs}/{scoreB.wickets} ({scoreB.overs} ov)</Text>
            </View>

            <View style={styles.modalActions}>
              <Button title="Cancel" onPress={() => setResultModal(false)} variant="secondary" style={styles.modalBtn} />
              <Button title={submittingResult ? 'Saving...' : 'Confirm Result'} onPress={handleRecordResult} disabled={submittingResult} style={styles.modalBtn} />
            </View>
            <View style={{ height: spacing.xl }} />
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, padding: spacing.lg },
  headerTitle: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.textLight },
  headerSub: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: colors.primaryDark, padding: spacing.lg },
  scoreBlock: { alignItems: 'center', opacity: 0.7 },
  scoreBlockActive: { opacity: 1 },
  scoreTeamName: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  scoreMain: { fontSize: typography.sizes.xxxl, fontWeight: typography.weights.extrabold, color: colors.textLight },
  scoreOvers: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  battingLabel: { fontSize: typography.sizes.xs, color: colors.secondary, fontWeight: typography.weights.bold, marginTop: 4 },
  vsText: { fontSize: typography.sizes.lg, color: 'rgba(255,255,255,0.5)', fontWeight: typography.weights.bold },
  section: { margin: spacing.base, marginBottom: spacing.sm },
  sectionTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.sm },
  teamRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  teamBtn: { flex: 1, padding: spacing.md, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  teamBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  teamBtnText: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium },
  teamBtnTextActive: { color: colors.textLight, fontWeight: typography.weights.bold },
  inputRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  inputGroup: { flex: 1 },
  inputLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginBottom: spacing.xs, fontWeight: typography.weights.medium },
  scoreInput: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, fontSize: typography.sizes.xl, textAlign: 'center', color: colors.text, fontWeight: typography.weights.bold },
  switchBtn: { margin: spacing.base, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: spacing.md, alignItems: 'center' },
  switchBtnText: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.primary },
  resultBtn: { margin: spacing.base, marginTop: spacing.xs, backgroundColor: colors.success, borderRadius: 10, padding: spacing.lg, alignItems: 'center' },
  resultBtnText: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textLight },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay },
  modalBox: { flex: 1, backgroundColor: colors.surface, marginTop: 80, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.xl },
  modalTitle: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.lg },
  modalLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.sm, marginTop: spacing.md },
  winnerRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  winnerBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  winnerBtnActive: { backgroundColor: colors.success, borderColor: colors.success },
  winnerBtnText: { fontSize: typography.sizes.sm, color: colors.text },
  winnerBtnTextActive: { color: colors.textLight, fontWeight: typography.weights.bold },
  motmScroll: { marginBottom: spacing.md },
  motmBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: spacing.sm },
  motmBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  motmBtnText: { fontSize: typography.sizes.sm, color: colors.text },
  motmBtnTextActive: { color: colors.textLight, fontWeight: typography.weights.bold },
  finalScores: { backgroundColor: colors.background, borderRadius: 8, padding: spacing.md, marginBottom: spacing.lg },
  finalScoreText: { fontSize: typography.sizes.base, color: colors.text, marginBottom: 4 },
  modalActions: { flexDirection: 'row', gap: spacing.sm },
  modalBtn: { flex: 1 },
});
