import { useEffect, useState } from "react";
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";
import { ConsumptionBar } from "../../types/consumption.types";
import { formatVolume } from "../../utils/formatVolume";
import { niceCeil } from "../../utils/niceScale";

const Y_AXIS_WIDTH = 44;
const LABEL_WIDTH = 40;
const NORMAL = "#7FB2F0";
const useSelected = themed((COLORS) => COLORS.primaryInk);
const OVER = "#F5A524";
const useOverSelected = themed((COLORS) => COLORS.orange);
const useFuture = themed((COLORS) => COLORS.track);

interface Props {
  bars: ConsumptionBar[];
  goal: number | null;
  selectedIndex: number | null;
  onSelect: (index: number | null) => void;
  /** Changes whenever the data set changes, to replay the grow-in animation. */
  animateKey: string;
  height?: number;
}

export default function ConsumptionBarChart({ bars, goal, selectedIndex, onSelect, animateKey, height = 180 }: Props) {
  const SELECTED = useSelected();
  const OVER_SELECTED = useOverSelected();
  const FUTURE = useFuture();
  const styles = useStyles();
  const [plotWidth, setPlotWidth] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // animating height cannot use the native driver
    }).start();
  }, [animateKey, progress]);

  const dataMax = Math.max(1, ...bars.map((b) => b.litres), goal ?? 0);
  const top = niceCeil(dataMax * 1.05);
  const n = bars.length;
  const hasSelection = selectedIndex !== null;

  const onPlotLayout = (e: LayoutChangeEvent) => setPlotWidth(e.nativeEvent.layout.width);

  return (
    <View style={styles.wrap}>
      {/* Y axis */}
      <View style={[styles.yAxis, { height }]}>
        {[1, 0.5, 0].map((f) => (
          <Text key={f} style={[styles.tick, { bottom: f * height - 7 }]}>
            {f === 0 ? "0" : formatVolume(top * f)}
          </Text>
        ))}
      </View>

      <View style={styles.plotCol}>
        <View style={[styles.plot, { height }]} onLayout={onPlotLayout}>
          {/* Grid lines */}
          {[0, 0.5, 1].map((f) => (
            <View key={f} style={[styles.grid, { bottom: f * height }]} />
          ))}

          {/* Goal line */}
          {goal !== null ? <View style={[styles.goalLine, { bottom: (goal / top) * height }]} /> : null}

          {/* Bars */}
          <View style={styles.barsRow}>
            {bars.map((b, i) => {
              const selected = selectedIndex === i;
              const over = goal !== null && b.litres > goal;
              const targetHeight = b.future ? 3 : Math.max(b.litres > 0 ? 3 : 2, (b.litres / top) * height);
              const color = b.future ? FUTURE : over ? (selected ? OVER_SELECTED : OVER) : selected ? SELECTED : NORMAL;

              return (
                <Pressable
                  key={b.key}
                  disabled={b.future}
                  onPress={() => onSelect(selected ? null : i)}
                  accessibilityRole="button"
                  accessibilityLabel={`${b.fullLabel}: ${formatVolume(b.litres)}`}
                  style={[styles.barSlot, { height }]}
                >
                  <Animated.View
                    style={[
                      styles.bar,
                      {
                        backgroundColor: color,
                        opacity: hasSelection && !selected ? 0.45 : 1,
                        height: b.future
                          ? 3
                          : progress.interpolate({ inputRange: [0, 1], outputRange: [2, targetHeight] }),
                      },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* X labels, positioned by bar so they never wrap */}
        <View style={styles.labels}>
          {plotWidth > 0
            ? bars.map((b, i) =>
                b.showLabel ? (
                  <Text
                    key={b.key}
                    numberOfLines={1}
                    style={[
                      styles.xLabel,
                      {
                        left: Math.min(
                          Math.max(((i + 0.5) * plotWidth) / n - LABEL_WIDTH / 2, -Y_AXIS_WIDTH / 2),
                          plotWidth - LABEL_WIDTH + 8,
                        ),
                      },
                      selectedIndex === i && styles.xLabelSelected,
                    ]}
                  >
                    {b.label}
                  </Text>
                ) : null,
              )
            : null}
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { flexDirection: "row" },
  yAxis: { width: Y_AXIS_WIDTH },
  tick: { position: "absolute", right: 8, color: COLORS.textFaint, fontSize: 10.5, fontWeight: "600" },
  plotCol: { flex: 1 },
  plot: { justifyContent: "flex-end" },
  grid: { position: "absolute", left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: COLORS.track },
  goalLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 0,
    borderTopWidth: 1.5,
    borderStyle: "dashed",
    borderColor: COLORS.greenInk,
  },
  barsRow: { flexDirection: "row", alignItems: "flex-end" },
  barSlot: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  bar: { width: "68%", maxWidth: 28, minWidth: 3, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  labels: { height: 20, marginTop: 6 },
  xLabel: {
    position: "absolute",
    top: 0,
    width: LABEL_WIDTH,
    textAlign: "center",
    color: COLORS.textDim,
    fontSize: 11,
    fontWeight: "600",
  },
  xLabelSelected: { color: COLORS.primaryInk, fontWeight: "800" },
}));
