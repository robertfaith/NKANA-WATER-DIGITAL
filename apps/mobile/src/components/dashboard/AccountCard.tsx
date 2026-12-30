import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { DashboardData } from "../../types/dashboard.types";

export default function AccountCard({ account }: { account: DashboardData["account"] }) {
  const styles = useStyles();
  const COLORS = useColors();
  const active = account.status === "active";

  return (
    <View style={styles.card}>
      {/* Top: icon, customer name, status */}
      <View style={styles.top}>
        <View style={styles.iconCircle}>
          <Ionicons name="water" size={22} color={COLORS.primaryInk} />
        </View>

        <View style={styles.nameWrap}>
          <Text style={styles.caption}>Account holder</Text>
          <Text style={styles.name} numberOfLines={1}>
            {account.customerName}
          </Text>
        </View>

        <View style={[styles.chip, { backgroundColor: active ? COLORS.successBg : COLORS.warningBg }]}>
          <View style={[styles.dot, { backgroundColor: active ? COLORS.green : COLORS.warning }]} />
          <Text style={[styles.chipText, { color: active ? COLORS.greenInk : COLORS.warning }]}>
            {active ? "Active" : "Suspended"}
          </Text>
        </View>
      </View>

      {/* Bottom: account number and meter number */}
      <View style={styles.details}>
        <View style={styles.detail}>
          <Text style={styles.label}>ACCOUNT NUMBER</Text>
          <Text style={styles.value} numberOfLines={1}>
            {account.accountNumber}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.detail}>
          <Text style={styles.label}>METER NUMBER</Text>
          <Text style={styles.value} numberOfLines={1}>
            {account.meterNumber ?? "Not assigned"}
          </Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },

  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.infoBg,
    alignItems: "center",
    justifyContent: "center",
  },
  nameWrap: { flex: 1 },
  caption: { color: COLORS.textDim, fontSize: 12, fontWeight: "600" },
  name: { color: COLORS.text, fontSize: 17, fontWeight: "800", marginTop: 1 },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontSize: 12, fontWeight: "700" },

  details: {
    flexDirection: "row",
    marginTop: 16,
    backgroundColor: COLORS.fieldBg,
    borderRadius: 14,
    paddingVertical: 12,
  },
  detail: { flex: 1, paddingHorizontal: 14 },
  divider: { width: 1, backgroundColor: COLORS.border },
  label: { color: COLORS.textFaint, fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8 },
  value: { color: COLORS.text, fontSize: 15, fontWeight: "800", marginTop: 4 },
}));