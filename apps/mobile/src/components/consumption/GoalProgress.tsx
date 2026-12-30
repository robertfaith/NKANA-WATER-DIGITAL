import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { formatVolume } from "../../utils/formatVolume";

interface Props {
  label: string;
  usedLitres: number;
  goalLitres: number;
}

export default function GoalProgress({ label, usedLitres, goalLitres }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const pct = goalLitres > 0 ? Math.round((usedLitres / goalLitres) * 100) : 0;
  const fill = Math.min(100, pct);
  const color = pct > 100 ? COLORS.danger : pct >= 80 ? "#F5A524" : COLORS.greenInk;
  const message =
    pct > 100
      ? "You are over your goal."
      : pct >= 80
        ? "Getting close to your goal."
        : "Well within your goal.";

  const [width] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(width, {
      toValue: fill,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [fill, width]);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>{label}</Text>
        <Text style={[styles.pct, { color }]}>{pct}%</Text>
      </View>

      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: color, width: width.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }) },
          ]}
        />
      </View>

      <Text style={styles.text}>
        {formatVolume(usedLitres)} of {formatVolume(goalLitres)}. {message}
      </Text>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, gap: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: COLORS.text, fontSize: 15.5, fontWeight: "800" },
  pct: { fontSize: 16, fontWeight: "800" },
  track: { height: 12, borderRadius: 6, backgroundColor: COLORS.track, overflow: "hidden" },
  fill: { height: 12, borderRadius: 6 },
  text: { color: COLORS.textDim, fontSize: 13.5, lineHeight: 19 },
}));
