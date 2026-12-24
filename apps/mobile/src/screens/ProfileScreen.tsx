import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import AppButton from "../components/common/AppButton";
import AppHeader from "../components/common/AppHeader";
import LoadingScreen from "../components/common/LoadingScreen";
import { COLORS } from "../constants/colors";
import { getDashboard } from "../services/accountService";
import { clearToken } from "../services/api";
import { DashboardData } from "../types/dashboard.types";

function Row({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    getDashboard().then(setData).catch(() => undefined);
  }, []);

  const logout = async () => {
    await clearToken();
    router.replace("/");
  };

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
         { /*<Row label="Meter Status" value={data.Meter.status === "Prepaid" ? "Prepaid" : "Postpaid"} />*/}
        </View>

        <AppButton label="Log out" variant="outline" onPress={logout} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
