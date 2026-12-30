import { StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";

export interface SummaryRow {
  label: string;
  value: string;
  strong?: boolean;
}

export default function SummaryRows({ title, rows }: { title?: string; rows: SummaryRow[] }) {
  const styles = useStyles();
  return (
    <View style={styles.card}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {rows.map((r, i) => (
        <View key={`${r.label}-${i}`} style={[styles.row, i === rows.length - 1 && styles.last]}>
          <Text style={styles.label}>{r.label}</Text>
          <Text style={[styles.value, r.strong && styles.strong]}>{r.value}</Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 6 },
  title: { color: COLORS.text, fontSize: 15.5, fontWeight: "800", paddingTop: 10, paddingBottom: 4 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  last: { borderBottomWidth: 0 },
  label: { color: COLORS.textDim, fontSize: 14 },
  value: { color: COLORS.text, fontSize: 14, fontWeight: "700", flexShrink: 1, textAlign: "right" },
  strong: { color: COLORS.primaryInk, fontSize: 16, fontWeight: "800" },
}));
