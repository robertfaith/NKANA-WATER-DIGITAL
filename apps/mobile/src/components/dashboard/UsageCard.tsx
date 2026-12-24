import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { COLORS } from "../../constants/colors";
import { UsagePoint } from "../../types/dashboard.types";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const RING = 84;
const STROKE = 9;
const RADIUS = (RING - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;
const MAX_BAR = 60;

interface Props {
  data: UsagePoint[];
  /** Monthly allowance in m³. The ring shows usage as a share of this. */
  allowance?: number;
}

export default function UsageCard({ data, allowance = 30 }: Props) {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<"this" | "last">("this");

  const hasLast = data.length > 1;
  const selectedIndex = period === "this" ? data.length - 1 : data.length - 2;
  const selected = data[selectedIndex];
  const label = period === "this" ? "This Month" : "Last Month";

  const units = selected?.units ?? 0;
  const pct = Math.round((units / Math.max(1, allowance)) * 100);
  const over = pct > 100;
  const max = Math.max(1, ...data.map((d) => d.units));

  // 0 -> pct, drives both the ring and the number
  const progress = useRef(new Animated.Value(0)).current;
  const [shownPct, setShownPct] = useState(0);

  useEffect(() => {
    const id = progress.addListener(({ value }) => setShownPct(Math.round(value)));
    return () => progress.removeListener(id);
  }, [progress]);

  useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: pct,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // SVG props cannot use the native driver
    }).start();
  }, [pct, period, progress]);

  // ring is capped at a full circle even if usage is over 100%
  const dashOffset = progress.interpolate({
    inputRange: [0, 100],
    outputRange: [CIRC, 0],
    extrapolate: "clamp",
  });

  const choose = (p: "this" | "last") => {
    setPeriod(p);
    setOpen(false);
  };

  return (
    <View style={styles.wrap}>
      {/* Heading row with dropdown */}
      <View style={styles.headRow}>
        <Text style={styles.title}>Water Usage</Text>

        <View>
          <Pressable style={styles.select} onPress={() => setOpen((o) => !o)} hitSlop={8}>
            <Text style={styles.selectText}>{label}</Text>
            <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={COLORS.primary} />
          </Pressable>

          {open && (
            <View style={styles.menu}>
              <Pressable style={styles.menuItem} onPress={() => choose("this")}>
                <Text style={[styles.menuText, period === "this" && styles.menuActive]}>This Month</Text>
              </Pressable>
              {hasLast && (
                <Pressable style={styles.menuItem} onPress={() => choose("last")}>
                  <Text style={[styles.menuText, period === "last" && styles.menuActive]}>Last Month</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Panel */}
      {!selected ? (
        <View style={styles.panel}>
          <Text style={styles.empty}>No readings yet.</Text>
        </View>
      ) : (
        <View style={styles.panel}>
          {/* Animated progress ring */}
          <View style={styles.ringWrap}>
            <Svg width={RING} height={RING}>
              <Circle
                cx={RING / 2}
                cy={RING / 2}
                r={RADIUS}
                stroke="#CFE2FA"
                strokeWidth={STROKE}
                fill="none"
              />
              <AnimatedCircle
                cx={RING / 2}
                cy={RING / 2}
                r={RADIUS}
                stroke={over ? COLORS.danger : COLORS.primary}
                strokeWidth={STROKE}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${CIRC}`}
                strokeDashoffset={dashOffset}
                rotation={-90}
                origin={`${RING / 2}, ${RING / 2}`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Ionicons name="water" size={16} color={over ? COLORS.danger : COLORS.primary} />
              <Text style={styles.pct}>{shownPct}%</Text>
            </View>
          </View>

          {/* Usage number */}
          <View style={styles.usage}>
            <Text style={styles.units}>{units} m³</Text>
            <Text style={styles.usedLabel}>Used {label}</Text>
          </View>

          <View style={styles.divider} />

          {/* Mini bar chart */}
          <View style={styles.bars}>
            {data.map((d, i) => (
              <View
                key={`${d.month}-${i}`}
                style={[
                  styles.bar,
                  { height: Math.max(8, (d.units / max) * MAX_BAR) },
                  i === selectedIndex && styles.barSelected,
                ]}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { zIndex: 20 }, // keeps the dropdown above the cards below

  headRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: "800" },
  select: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  selectText: { color: COLORS.primary, fontSize: 14, fontWeight: "700" },

  menu: {
    position: "absolute",
    top: 32,
    right: 0,
    minWidth: 130,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 4,
    shadowColor: COLORS.primaryDark,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
    zIndex: 30,
  },
  menuItem: { paddingVertical: 10, paddingHorizontal: 14 },
  menuText: { color: COLORS.text, fontSize: 14, fontWeight: "600" },
  menuActive: { color: COLORS.primary, fontWeight: "800" },

  panel: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.infoBg,
    borderRadius: 22,
    padding: 16,
    gap: 14,
  },
  empty: { color: COLORS.textDim, fontSize: 14 },

  ringWrap: { width: RING, height: RING, alignItems: "center", justifyContent: "center" },
  ringCenter: { position: "absolute", alignItems: "center", justifyContent: "center", gap: 1 },
  pct: { color: COLORS.text, fontSize: 15, fontWeight: "800" },

  usage: { flexShrink: 1 },
  units: { color: COLORS.text, fontSize: 24, fontWeight: "800" },
  usedLabel: { color: COLORS.textDim, fontSize: 12.5, marginTop: 2 },

  divider: { width: 1, alignSelf: "stretch", backgroundColor: "#C3D9F5" },

  bars: { flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: MAX_BAR },
  bar: { width: 8, borderRadius: 4, backgroundColor: "#7FB2F0" },
  barSelected: { backgroundColor: COLORS.primaryDark },
});