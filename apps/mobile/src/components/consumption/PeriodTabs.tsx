import { Pressable, StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";
import { AVAILABLE_PERIODS } from "../../constants/consumption";
import { Period } from "../../types/consumption.types";

const TABS = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
].filter((tab): tab is { id: Period; label: string } => AVAILABLE_PERIODS.includes(tab.id as Period));

export default function PeriodTabs({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const styles = useStyles();
  // One choice is no choice
  if (TABS.length < 2) return null;

  return (
    <View style={styles.track} accessibilityRole="tablist">
      {TABS.map((t) => {
        const active = t.id === value;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(t.id)}
            style={[styles.tab, active && styles.tabActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  track: { flexDirection: "row", backgroundColor: COLORS.track, borderRadius: 16, padding: 4 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: 12 },
  tabActive: {
    backgroundColor: COLORS.card,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  text: { color: COLORS.textDim, fontSize: 14.5, fontWeight: "700" },
  textActive: { color: COLORS.primaryInk, fontWeight: "800" },
}));
