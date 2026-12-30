import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { Tip } from "../../utils/consumptionInsights";

export default function TipsCard({ tips }: { tips: Tip[] }) {
  const styles = useStyles();
  const COLORS = useColors();
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Ionicons name="bulb" size={20} color="#F5A524" />
        <Text style={styles.title}>Water-saving tips</Text>
      </View>

      {tips.map((t, i) => (
        <View key={t.id} style={[styles.row, i === tips.length - 1 && { borderBottomWidth: 0 }]}>
          <View style={styles.icon}>
            <Ionicons name={t.icon} size={18} color={COLORS.primaryInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>{t.title}</Text>
            <Text style={styles.tipText}>{t.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 14 },
  head: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  title: { color: COLORS.text, fontSize: 16, fontWeight: "800" },
  row: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  icon: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.infoBg, alignItems: "center", justifyContent: "center" },
  tipTitle: { color: COLORS.text, fontSize: 14.5, fontWeight: "800" },
  tipText: { color: COLORS.textDim, fontSize: 13, lineHeight: 18, marginTop: 2 },
}));
