import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { Customer } from "../../types/services.types";

export default function AccountSummaryCard({ customer }: { customer: Customer }) {
  const styles = useStyles();
  const COLORS = useColors();
  const prepaid = customer.accountType === "prepaid";
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <Ionicons name="person" size={20} color={COLORS.primaryInk} />
        </View>
        <View style={styles.nameWrap}>
          <Text style={styles.caption}>Account holder</Text>
          <Text style={styles.name} numberOfLines={1}>
            {customer.fullName}
          </Text>
        </View>
        <View style={styles.type}>
          <Text style={styles.typeText}>{prepaid ? "Prepaid" : "Postpaid"}</Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detail}>
          <Text style={styles.label}>ACCOUNT NUMBER</Text>
          <Text style={styles.value} numberOfLines={1}>
            {customer.accountNumber}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.detail}>
          <Text style={styles.label}>METER NUMBER</Text>
          <Text style={styles.value} numberOfLines={1}>
            {customer.meterNumber}
          </Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.infoBg,
    alignItems: "center",
    justifyContent: "center",
  },
  nameWrap: { flex: 1 },
  caption: { color: COLORS.textDim, fontSize: 12, fontWeight: "600" },
  name: { color: COLORS.text, fontSize: 16, fontWeight: "800" },
  type: { backgroundColor: COLORS.infoBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  typeText: { color: COLORS.primaryDark, fontSize: 12, fontWeight: "800" },
  details: { flexDirection: "row", marginTop: 12, backgroundColor: COLORS.fieldBg, borderRadius: 12, paddingVertical: 10 },
  detail: { flex: 1, paddingHorizontal: 12 },
  divider: { width: 1, backgroundColor: COLORS.border },
  label: { color: COLORS.textFaint, fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  value: { color: COLORS.text, fontSize: 14, fontWeight: "800", marginTop: 3 },
}));
