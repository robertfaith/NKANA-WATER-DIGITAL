import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { themed, useColors } from "../../constants/theme";
import { UsagePoint } from "../../types/dashboard.types";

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
  const styles = useStyles();
  const COLORS = useColors();
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<"this" | "last">("this");

  const hasLast = data.length > 1;
  const selectedIndex = period === "this" ? data.length - 1 : data.length - 2;
  const selected = data[selectedIndex];
  // The newest reading may be from an earlier month, so name the month itself
  const label = selected?.month ?? "This Month";

  const units = selected?.units ?? 0;
  const pct = Math.round((units / Math.max(1, allowance)) * 100);
  const over = pct > 100;
  const max = Math.max(1, ...data.map((d) => d.units));
  const ringPct = Math.min(100, Math.max(0, pct));
  const dashOffset = CIRC * (1 - ringPct / 100);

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
            <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={COLORS.primaryInk} />
          </Pressable>

          {open && (
            <View style={styles.menu}>
              <Pressable style={styles.menuItem} onPress={() => choose("this")}>
                <Text style={[styles.menuText, period === "this" && styles.menuActive]}>{data[data.length - 1]?.month ?? "This Month"}</Text>
              </Pressable>
              {hasLast && (
                <Pressable style={styles.menuItem} onPress={() => choose("last")}>
                  <Text style={[styles.menuText, period === "last" && styles.menuActive]}>{data[data.length - 2].month}</Text>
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
                stroke={COLORS.track}
                strokeWidth={STROKE}
                fill="none"
              />
              <Circle
                cx={RING / 2}
                cy={RING / 2}
                r={RADIUS}
                stroke={over ? COLORS.danger : COLORS.primaryInk}
                strokeWidth={STROKE}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${CIRC} ${CIRC}`}
                strokeDashoffset={dashOffset}
                rotation={-90}
                originX={RING / 2}
                originY={RING / 2}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Ionicons name="water" size={16} color={over ? COLORS.danger : COLORS.primaryInk} />
              <Text style={styles.pct}>{pct}%</Text>
            </View>
          </View>

          {/* Usage number */}
          <View style={styles.usage}>
            <Text style={styles.units}>{units} m³</Text>
            <Text style={styles.usedLabel}>Used in {selected.month}</Text>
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

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { zIndex: 20 }, // keeps the dropdown above the cards below

  headRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: "800" },
  select: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  selectText: { color: COLORS.primaryInk, fontSize: 14, fontWeight: "700" },

  menu: {
    position: "absolute",
    top: 32,
    right: 0,
    minWidth: 130,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 4,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
    zIndex: 30,
  },
  menuItem: { paddingVertical: 10, paddingHorizontal: 14 },
  menuText: { color: COLORS.text, fontSize: 14, fontWeight: "600" },
  menuActive: { color: COLORS.primaryInk, fontWeight: "800" },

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

  divider: { width: 1, alignSelf: "stretch", backgroundColor: COLORS.border },

  bars: { flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: MAX_BAR },
  bar: { width: 8, borderRadius: 4, backgroundColor: "#7FB2F0" },
  barSelected: { backgroundColor: COLORS.primaryDark },
}));