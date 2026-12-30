import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";

type Tone = "info" | "warning" | "success" | "danger";

const useTones = themed((COLORS): Record<Tone, { bg: string; fg: string; icon: keyof typeof Ionicons.glyphMap }> => ({
  info: { bg: COLORS.infoBg, fg: COLORS.primaryDark, icon: "information-circle" },
  warning: { bg: COLORS.warningBg, fg: COLORS.warning, icon: "warning" },
  success: { bg: COLORS.successBg, fg: COLORS.greenText, icon: "checkmark-circle" },
  danger: { bg: COLORS.dangerBg, fg: COLORS.danger, icon: "alert-circle" },
}));

export default function Notice({ tone = "info", children }: { tone?: Tone; children: string }) {
  const TONES = useTones();
  const t = TONES[tone];
  return (
    <View style={[styles.box, { backgroundColor: t.bg }]} accessibilityRole="alert">
      <Ionicons name={t.icon} size={20} color={t.fg} />
      <Text style={[styles.text, { color: t.fg }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 14, alignItems: "flex-start" },
  text: { flex: 1, fontSize: 13.5, lineHeight: 19, fontWeight: "600" },
});
