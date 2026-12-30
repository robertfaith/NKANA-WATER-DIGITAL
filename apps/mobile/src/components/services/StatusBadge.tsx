import { StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";
import { BillStatus } from "../../types/services.types";

const useMap = themed((COLORS): Record<BillStatus, { label: string; bg: string; fg: string }> => ({
  paid: { label: "Paid", bg: COLORS.successBg, fg: COLORS.greenText },
  unpaid: { label: "Unpaid", bg: COLORS.warningBg, fg: COLORS.warning },
  partial: { label: "Part paid", bg: COLORS.warningBg, fg: COLORS.warning },
  overdue: { label: "Overdue", bg: COLORS.dangerBg, fg: COLORS.danger },
}));

export default function StatusBadge({ status }: { status: BillStatus }) {
  const MAP = useMap();
  const s = MAP[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  text: { fontSize: 12, fontWeight: "800" },
});
