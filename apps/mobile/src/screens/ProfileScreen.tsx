import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import AppButton from "../components/common/AppButton";
import AppHeader from "../components/common/AppHeader";
import GateMessage from "../components/common/GateMessage";
import LoadingScreen from "../components/common/LoadingScreen";
import ThemePicker from "../components/common/ThemePicker";
import { themed } from "../constants/theme";
import { getDashboard } from "../services/accountService";
import { sessionStore } from "../services/session";
import { DashboardData } from "../types/dashboard.types";

function Row({ label, value }: { label: string; value?: string }) {
  const styles = useStyles();
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const styles = useStyles();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getDashboard()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your profile."));
  }, []);

  // Runs each time the tab opens, so changes from Update Profile show straight away
  useFocusEffect(load);

  // SessionGate returns to the login screen as soon as the session ends
  const logout = () => void sessionStore.signOut();

  if (!data && error) {
    return (
      <GateMessage title="Could not load your profile" message={error}>
        <AppButton label="Try again" onPress={load} />
        <AppButton label="Log out" variant="outline" onPress={logout} />
      </GateMessage>
    );
  }
  if (!data) return <LoadingScreen />;

  const initial = data.user.fullName.trim().charAt(0).toUpperCase();

  return (
    <View style={styles.flex}>
      <AppHeader title="My Profile" subtitle="Account details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.name}>{data.user.fullName}</Text>
        </View>

        <View style={styles.card}>
          <Row label="Account number" value={data.account.accountNumber} />
          <Row label="Meter number" value={data.account.meterNumber} />
          <Row label="Address" value={data.account.address} />
          <Row label="Mobile number" value={data.user.phone} />
          <Row label="Status" value={data.account.status === "active" ? "Active" : "Suspended"} />
        </View>

        <ThemePicker />

        <AppButton label="Update profile" onPress={() => router.push("/service/update-profile")} />
        <AppButton label="Notifications" variant="outline" onPress={() => router.push("/notifications")} />
        <AppButton label="Log out" variant="outline" onPress={logout} />
      </ScrollView>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 16 },
  avatarWrap: { alignItems: "center", marginTop: 8 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: COLORS.white, fontSize: 30, fontWeight: "800" },
  name: { marginTop: 10, color: COLORS.text, fontSize: 18, fontWeight: "800" },
  card: { backgroundColor: COLORS.card, borderRadius: 16, paddingHorizontal: 16 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    gap: 16,
  },
  rowLabel: { color: COLORS.textDim, fontSize: 14 },
  rowValue: { color: COLORS.text, fontSize: 14, fontWeight: "700", flexShrink: 1, textAlign: "right" },
}));
