import React, { useState, useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { getUser } from '../store/authStore';

import HomeScreen from '../screens/member/HomeScreen';
import ProfileScreen from '../screens/member/ProfileScreen';
import EditProfileScreen from '../screens/member/EditProfileScreen';
import TeamsScreen from '../screens/teams/TeamsScreen';
import TeamDetailScreen from '../screens/teams/TeamDetailScreen';
import MatchesScreen from '../screens/matches/MatchesScreen';
import MatchDetailScreen from '../screens/matches/MatchDetailScreen';
import PaymentsScreen from '../screens/payments/PaymentsScreen';
import EventsScreen from '../screens/events/EventsScreen';
import EventDetailScreen from '../screens/events/EventDetailScreen';
import CharityScreen from '../screens/charity/CharityScreen';
import CauseDetailScreen from '../screens/charity/CauseDetailScreen';
import TournamentsScreen from '../screens/tournaments/TournamentsScreen';
import TournamentDetailScreen from '../screens/tournaments/TournamentDetailScreen';

// Admin screens
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import PendingApprovalsScreen from '../screens/admin/PendingApprovalsScreen';
import MemberManagementScreen from '../screens/admin/MemberManagementScreen';
import MemberDetailAdminScreen from '../screens/admin/MemberDetailAdminScreen';
import CreateMatchScreen from '../screens/admin/CreateMatchScreen';
import ManageMatchScreen from '../screens/admin/ManageMatchScreen';
import LiveScoringScreen from '../screens/admin/LiveScoringScreen';

// Bidding screens
import AuctionHomeScreen from '../screens/bidding/AuctionHomeScreen';
import LiveAuctionScreen from '../screens/bidding/LiveAuctionScreen';
import AuctionResultScreen from '../screens/bidding/AuctionResultScreen';
import GuestPlayerRegisterScreen from '../screens/bidding/GuestPlayerRegisterScreen';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home: '🏠',
  Matches: '🏏',
  Teams: '👥',
  Payments: '💳',
  More: '☰',
  Admin: '⚙️',
};

const stackOpts = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.textLight,
  headerTitleStyle: { fontWeight: typography.weights.bold },
};

function HomeStack() {
  const S = createNativeStackNavigator();
  return (
    <S.Navigator screenOptions={stackOpts}>
      <S.Screen name="HomeMain" component={HomeScreen} options={{ title: 'Cricket Maniac' }} />
      <S.Screen name="AuctionHome" component={AuctionHomeScreen} options={{ title: 'IPL Auction' }} />
      <S.Screen name="LiveAuction" component={LiveAuctionScreen} options={{ title: 'Live Auction', headerShown: false }} />
      <S.Screen name="AuctionResult" component={AuctionResultScreen} options={{ title: 'Auction Results' }} />
      <S.Screen name="GuestPlayerRegister" component={GuestPlayerRegisterScreen} options={{ title: 'Register as Guest Player' }} />
    </S.Navigator>
  );
}

function MatchesStack() {
  const S = createNativeStackNavigator();
  return (
    <S.Navigator screenOptions={stackOpts}>
      <S.Screen name="MatchesList" component={MatchesScreen} options={{ title: 'Matches' }} />
      <S.Screen name="MatchDetail" component={MatchDetailScreen} options={{ title: 'Match Detail' }} />
    </S.Navigator>
  );
}

function TeamsStack() {
  const S = createNativeStackNavigator();
  return (
    <S.Navigator screenOptions={stackOpts}>
      <S.Screen name="TeamsList" component={TeamsScreen} options={{ title: 'Teams' }} />
      <S.Screen name="TeamDetail" component={TeamDetailScreen} options={{ title: 'Team' }} />
      <S.Screen name="AuctionHome" component={AuctionHomeScreen} options={{ title: 'IPL Auction' }} />
      <S.Screen name="LiveAuction" component={LiveAuctionScreen} options={{ title: 'Live Auction', headerShown: false }} />
      <S.Screen name="AuctionResult" component={AuctionResultScreen} options={{ title: 'Auction Results' }} />
      <S.Screen name="GuestPlayerRegister" component={GuestPlayerRegisterScreen} options={{ title: 'Register as Guest Player' }} />
    </S.Navigator>
  );
}

function PaymentsStack() {
  const S = createNativeStackNavigator();
  return (
    <S.Navigator screenOptions={stackOpts}>
      <S.Screen name="PaymentsMain" component={PaymentsScreen} options={{ title: 'My Payments' }} />
    </S.Navigator>
  );
}

function MoreStack() {
  const S = createNativeStackNavigator();
  return (
    <S.Navigator screenOptions={stackOpts}>
      <S.Screen name="Events" component={EventsScreen} options={{ title: 'Events' }} />
      <S.Screen name="EventDetail" component={EventDetailScreen} options={{ title: 'Event Detail' }} />
      <S.Screen name="Charity" component={CharityScreen} options={{ title: 'Charity' }} />
      <S.Screen name="CauseDetail" component={CauseDetailScreen} options={{ title: 'Cause Detail' }} />
      <S.Screen name="Tournaments" component={TournamentsScreen} options={{ title: 'Tournaments' }} />
      <S.Screen name="TournamentDetail" component={TournamentDetailScreen} options={{ title: 'Tournament' }} />
      <S.Screen name="Profile" component={ProfileScreen} options={{ title: 'My Profile' }} />
      <S.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
    </S.Navigator>
  );
}

function AdminStack() {
  const S = createNativeStackNavigator();
  return (
    <S.Navigator screenOptions={stackOpts}>
      <S.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ title: 'Admin Dashboard' }} />
      <S.Screen name="PendingApprovals" component={PendingApprovalsScreen} options={{ title: 'Pending Approvals' }} />
      <S.Screen name="MemberManagement" component={MemberManagementScreen} options={{ title: 'Members' }} />
      <S.Screen name="MemberDetailAdmin" component={MemberDetailAdminScreen} options={{ title: 'Member Details' }} />
      <S.Screen name="CreateMatch" component={CreateMatchScreen} options={{ title: 'Create Match' }} />
      <S.Screen name="ManageMatch" component={ManageMatchScreen} options={{ title: 'Manage Matches' }} />
      <S.Screen name="LiveScoring" component={LiveScoringScreen} options={{ title: 'Live Scoring', headerShown: false }} />
      <S.Screen name="MatchDetail" component={MatchDetailScreen} options={{ title: 'Match Detail' }} />
    </S.Navigator>
  );
}

export default function MainNavigator() {
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    getUser().then(u => setUserRole(u?.role || 'member'));
  }, []);

  const isAdmin = userRole === 'admin';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => (
          <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{TAB_ICONS[route.name]}</Text>
        ),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { borderTopColor: colors.border, paddingBottom: 4, height: 60 },
        tabBarLabelStyle: { fontSize: typography.sizes.xs, marginBottom: 4 },
      })}
    >
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="Matches" component={MatchesStack} />
      <Tab.Screen name="Teams" component={TeamsStack} />
      <Tab.Screen name="Payments" component={PaymentsStack} />
      <Tab.Screen name="More" component={MoreStack} />
      {isAdmin && (
        <Tab.Screen
          name="Admin"
          component={AdminStack}
          options={{
            tabBarActiveTintColor: colors.error,
          }}
        />
      )}
    </Tab.Navigator>
  );
}
