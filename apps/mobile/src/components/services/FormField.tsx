import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { themed, useColors } from "../../constants/theme";

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  hint?: string;
  /** Read-only, verified information. */
  locked?: boolean;
  /** Small green badge next to the label, e.g. "Verified". */
  badge?: string;
  prefix?: string;
}

export default function FormField({ label, error, hint, locked, badge, prefix, multiline, style, ...input }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {badge ? (
          <View style={styles.badge}>
            <Ionicons name="shield-checkmark" size={12} color={COLORS.greenInk} />
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.box,
          multiline && styles.boxMulti,
          locked && styles.boxLocked,
          !!error && styles.boxError,
        ]}
      >
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          {...input}
          multiline={multiline}
          editable={!locked && input.editable !== false}
          placeholderTextColor={COLORS.textFaint}
          style={[styles.input, multiline && styles.inputMulti, locked && { color: COLORS.textDim }, style]}
        />
        {locked ? <Ionicons name="lock-closed" size={16} color={COLORS.textFaint} /> : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { gap: 6 },
  labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { color: COLORS.text, fontSize: 13.5, fontWeight: "700" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: { color: COLORS.greenInk, fontSize: 11, fontWeight: "800" },
  box: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 8,
  },
  boxMulti: { alignItems: "flex-start" },
  boxLocked: { backgroundColor: COLORS.lockedBg },
  boxError: { borderColor: COLORS.danger },
  prefix: { color: COLORS.textDim, fontSize: 15, fontWeight: "700" },
  input: { flex: 1, paddingVertical: 13, fontSize: 15.5, color: COLORS.text, fontWeight: "600" },
  inputMulti: { minHeight: 96, textAlignVertical: "top" },
  error: { color: COLORS.danger, fontSize: 12.5, fontWeight: "600" },
  hint: { color: COLORS.textDim, fontSize: 12.5 },
}));
