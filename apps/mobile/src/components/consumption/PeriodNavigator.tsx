import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../constants/colors";

interface Props {
  label: string;
  subLabel: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export default function PeriodNavigator({ label, subLabel, canPrev, canNext, onPrev, onNext }: Props) {
  return (
    <View style={styles.row}>
      <Arrow icon="chevron-back" disabled={!canPrev} onPress={onPrev} label="Previous period" />
      <View style={styles.center}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {subLabel}
        </Text>
      </View>
      <Arrow icon="chevron-forward" disabled={!canNext} onPress={onNext} label="Next period" />
    </View>
  );
}

function Arrow({
  icon,
  disabled,
  onPress,
  label,
}: {
  icon: "chevron-back" | "chevron-forward";
  disabled: boolean;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.arrow, disabled && styles.arrowDisabled, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={icon} size={20} color={disabled ? COLORS.textFaint : COLORS.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  center: { flex: 1, alignItems: "center" },
  label: { color: COLORS.text, fontSize: 17, fontWeight: "800" },
  sub: { color: COLORS.textDim, fontSize: 12.5, marginTop: 1 },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primaryDark,
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  arrowDisabled: { backgroundColor: "#E4EDF8", shadowOpacity: 0, elevation: 0 },
});
