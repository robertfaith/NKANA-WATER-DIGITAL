import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import AppButton from "../common/AppButton";
import Notice from "./Notice";
import SummaryRows, { SummaryRow } from "./SummaryRows";

interface Props {
  title: string;
  message: string;
  referenceLabel: string;
  reference: string;
  rows?: SummaryRow[];
  /** Shown as a warning banner, e.g. "Simulated transaction". */
  demoNote?: string;
  extra?: { label: string; value: string };
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export default function SuccessView({
  title,
  message,
  referenceLabel,
  reference,
  rows,
  demoNote,
  extra,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const [scale] = useState(() => new Animated.Value(0.4));

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  }, [scale]);

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.circle, { transform: [{ scale }] }]}>
        <Ionicons name="checkmark" size={46} color={COLORS.white} />
      </Animated.View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      <View style={styles.refBox}>
        <Text style={styles.refLabel}>{referenceLabel}</Text>
        <Text style={styles.ref} selectable>
          {reference}
        </Text>
      </View>

      {extra ? (
        <View style={styles.refBox}>
          <Text style={styles.refLabel}>{extra.label}</Text>
          <Text style={styles.ref} selectable>
            {extra.value}
          </Text>
        </View>
      ) : null}

      {rows && rows.length > 0 ? (
        <View style={styles.full}>
          <SummaryRows rows={rows} />
        </View>
      ) : null}

      {demoNote ? (
        <View style={styles.full}>
          <Notice tone="warning">{demoNote}</Notice>
        </View>
      ) : null}

      <View style={styles.actions}>
        <AppButton label={primaryLabel} onPress={onPrimary} />
        {secondaryLabel && onSecondary ? <AppButton label={secondaryLabel} variant="outline" onPress={onSecondary} /> : null}
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { alignItems: "center", gap: 12 },
  circle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: COLORS.green,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  title: { color: COLORS.text, fontSize: 22, fontWeight: "800", textAlign: "center", marginTop: 6 },
  message: { color: COLORS.textDim, fontSize: 14.5, lineHeight: 21, textAlign: "center", paddingHorizontal: 8 },
  refBox: {
    alignSelf: "stretch",
    backgroundColor: COLORS.infoBg,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
    gap: 4,
  },
  refLabel: { color: COLORS.textDim, fontSize: 11.5, fontWeight: "800", letterSpacing: 0.6 },
  ref: { color: COLORS.primaryDark, fontSize: 17, fontWeight: "800", letterSpacing: 0.4 },
  full: { alignSelf: "stretch" },
  actions: { alignSelf: "stretch", gap: 10, marginTop: 6 },
}));
