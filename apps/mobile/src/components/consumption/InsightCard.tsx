import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../constants/colors";
import { Insight } from "../../utils/consumptionInsights";

const TONES = {
  good: { bg: "#E8F7EE", fg: "#14753A" },
  warn: { bg: "#FFF3DB", fg: "#B7791F" },
  info: { bg: "#E6F0FF", fg: COLORS.primaryDark },
  danger: { bg: "#FDECEC", fg: COLORS.danger },
} as const;

interface Props {
  insight: Insight;
  onAction: (route: NonNullable<Insight["action"]>["route"]) => void;
}

export default function InsightCard({ insight, onAction }: Props) {
  const tone = TONES[insight.tone];
  return (
    <View style={[styles.card, { backgroundColor: tone.bg }]}>
      <View style={[styles.icon, { backgroundColor: COLORS.card }]}>
        <Ionicons name={insight.icon} size={20} color={tone.fg} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: tone.fg }]}>{insight.title}</Text>
        <Text style={styles.text}>{insight.text}</Text>
        {insight.action ? (
          <Pressable
            onPress={() => onAction(insight.action!.route)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.action, { borderColor: tone.fg }, pressed && { opacity: 0.7 }]}
          >
            <Text style={[styles.actionText, { color: tone.fg }]}>{insight.action.label}</Text>
            <Ionicons name="arrow-forward" size={14} color={tone.fg} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: 12, borderRadius: 18, padding: 14 },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, gap: 4 },
  title: { fontSize: 15, fontWeight: "800" },
  text: { color: COLORS.text, fontSize: 13.5, lineHeight: 19 },
  action: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 6,
  },
  actionText: { fontSize: 13, fontWeight: "800" },
});
