import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../constants/colors";

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
  value: string;
  label: string;
  sub?: string;
}

export default function StatCard({ icon, color, bg, value, label, sub }: Props) {
  return (
    <View style={styles.card}>
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      {sub ? (
        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    gap: 3,
    shadowColor: COLORS.primaryDark,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  value: { color: COLORS.text, fontSize: 18, fontWeight: "800" },
  label: { color: COLORS.textDim, fontSize: 12, fontWeight: "600" },
  sub: { color: COLORS.textFaint, fontSize: 11 },
});
