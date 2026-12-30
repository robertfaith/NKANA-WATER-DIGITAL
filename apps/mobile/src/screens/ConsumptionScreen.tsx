import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import AppButton from "../components/common/AppButton";
import ConsumptionBarChart from "../components/consumption/ConsumptionBarChart";
import GoalProgress from "../components/consumption/GoalProgress";
import InsightCard from "../components/consumption/InsightCard";
import PeriodNavigator from "../components/consumption/PeriodNavigator";
import PeriodTabs from "../components/consumption/PeriodTabs";
import StatCard from "../components/consumption/StatCard";
import TipsCard from "../components/consumption/TipsCard";
import ServiceScreenLayout from "../components/services/ServiceScreenLayout";
import { themed, useColors } from "../constants/theme";
import { AVAILABLE_PERIODS, MAX_OFFSET_BACK } from "../constants/consumption";
import { getConsumption } from "../services/consumptionService";
import { useCustomerStore } from "../services/customerStore";
import { ConsumptionSummary, Period } from "../types/consumption.types";
import { round2 } from "../utils/billing";
import { buildInsights, compare, pickTips } from "../utils/consumptionInsights";
import { formatVolume } from "../utils/formatVolume";

export default function ConsumptionScreen() {
  const styles = useStyles();
  const COLORS = useColors();
  const router = useRouter();
  const { customer } = useCustomerStore();
  const prepaid = customer.accountType === "prepaid";

  const [period, setPeriod] = useState<Period>(AVAILABLE_PERIODS[0]);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<ConsumptionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (p: Period, o: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await getConsumption(p, o);
      if (id !== requestId.current) return; // a newer request replaced this one
      setData(res);
      setSelected(null);
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e instanceof Error ? e.message : "Could not load your water usage.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(period, offset);
  }, [period, offset, load]);

  const changePeriod = (p: Period) => {
    if (p === period) return;
    setPeriod(p);
    setOffset(0);
  };

  const insights = useMemo(
    () => (data ? buildInsights(data, { prepaid, creditM3: customer.waterCreditM3 }) : []),
    [data, prepaid, customer.waterCreditM3],
  );
  const tips = useMemo(() => (data ? pickTips(data) : []), [data]);

  const subtitle = "How you use water";

  /* ----------------------------- first load / error ----------------------------- */
  if (!data) {
    return (
      <ServiceScreenLayout title="My Consumption" subtitle={subtitle}>
        <PeriodTabs value={period} onChange={changePeriod} />
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="cloud-offline-outline" size={32} color={COLORS.danger} />
            <Text style={styles.errorText}>{error}</Text>
            <AppButton label="Try again" onPress={() => load(period, offset)} style={{ alignSelf: "stretch" }} />
          </View>
        ) : (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primaryInk} />
            <Text style={styles.loadingText}>Loading your water usage…</Text>
          </View>
        )}
      </ServiceScreenLayout>
    );
  }

  /* --------------------------------- readout --------------------------------- */
  // Tapping a month opens that month. Tapping a day or an hour only shows its amount.
  const monthly = data.period === "month";
  const lastBar = data.bars.length - 1;
  const highlighted = monthly ? lastBar + data.offset : selected;
  const onSelect = (index: number | null) => {
    if (!monthly) setSelected(index);
    else if (index !== null) setOffset(index - lastBar);
  };

  const sel = !monthly && selected !== null ? data.bars[selected] : null;
  const bigValue = formatVolume(sel ? sel.litres : data.totalLitres);
  const caption = sel
    ? sel.fullLabel
    : monthly
      ? `Used in ${data.rangeLabel}`
      : data.period === "day" && data.offset === 0
        ? "Used so far today"
        : `Total used in ${data.rangeLabel}`;
  const cmp = compare(data);
  const lessThanBefore = cmp ? cmp.pct < 0 : false;
  const estimatedCharge = round2((data.totalLitres / 1000) * customer.tariffPerM3);

  const peakCaption = data.peak ? `Peak · ${data.peak.label}` : "Peak";

  return (
    <ServiceScreenLayout title="My Consumption" subtitle={subtitle}>
      <PeriodTabs value={period} onChange={changePeriod} />

      <PeriodNavigator
        label={data.rangeLabel}
        subLabel={data.subLabel}
        canPrev={offset > -MAX_OFFSET_BACK[period]}
        canNext={offset < 0}
        onPrev={() => setOffset((o) => o - 1)}
        onNext={() => setOffset((o) => Math.min(0, o + 1))}
      />

      {/* Chart card */}
      <View style={[styles.chartCard, loading && { opacity: 0.6 }]}>
        <View style={styles.readoutRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.big}>{bigValue}</Text>
            <Text style={styles.caption} numberOfLines={1}>
              {caption}
            </Text>
          </View>

          {cmp && !sel ? (
            <View style={[styles.delta, { backgroundColor: lessThanBefore ? COLORS.successBg : cmp.pct > 3 ? COLORS.amberBg : COLORS.infoBg }]}>
              <Ionicons
                name={lessThanBefore ? "arrow-down" : cmp.pct > 3 ? "arrow-up" : "remove"}
                size={14}
                color={lessThanBefore ? COLORS.greenText : cmp.pct > 3 ? COLORS.warning : COLORS.primaryDark}
              />
              <Text
                style={[
                  styles.deltaText,
                  { color: lessThanBefore ? COLORS.greenText : cmp.pct > 3 ? COLORS.warning : COLORS.primaryDark },
                ]}
              >
                {Math.abs(cmp.pct)}% vs {data.previousLabel}
              </Text>
            </View>
          ) : null}
        </View>

        <ConsumptionBarChart
          bars={data.bars}
          goal={data.chartGoalLitres}
          selectedIndex={highlighted}
          onSelect={onSelect}
          animateKey={monthly ? "month" : `${data.period}-${data.offset}`}
        />

        <View style={styles.legend}>
          <Legend color="#7FB2F0" label="Usage" />
          {data.chartGoalLitres !== null ? <Legend color="#F5A524" label={monthly ? "Over monthly goal" : "Over daily goal"} /> : null}
          {data.chartGoalLitres !== null ? <Legend color={COLORS.greenInk} label="Goal" dashed /> : null}
        </View>

        <Text style={styles.hint}>{monthly ? "Tap a month to see its usage." : "Tap a bar to see its exact usage."}</Text>
      </View>

      {/* Stats */}
      <View style={styles.stats}>
        <StatCard
          icon="speedometer-outline"
          color={COLORS.primaryInk}
          bg={COLORS.infoBg}
          value={formatVolume(data.averageLitres)}
          label={data.averageLabel}
        />
        <StatCard
          icon="flash-outline"
          color={COLORS.orange}
          bg={COLORS.amberBg}
          value={data.peak ? formatVolume(data.peak.litres) : "–"}
          label="Highest"
          sub={peakCaption.replace("Peak · ", "")}
        />
        {prepaid ? (
          <StatCard
            icon="wallet-outline"
            color={COLORS.greenInk}
            bg={COLORS.successBg}
            value={`${customer.waterCreditM3} m³`}
            label="Credit left"
          />
        ) : (
          <StatCard
            icon="cash-outline"
            color={COLORS.greenInk}
            bg={COLORS.successBg}
            value={estimatedCharge.toFixed(2)}
            label="Est. charge"
            sub="In Kwacha"
          />
        )}
      </View>

      <GoalProgress label={data.periodGoalLabel} usedLitres={data.totalLitres} goalLitres={data.periodGoalLitres} />

      {/* Advice */}
      {insights.length > 0 ? (
        <>
          <Text style={styles.section}>Insights and advice</Text>
          {insights.map((i) => (
            <InsightCard key={i.id} insight={i} onAction={(route) => router.push(route)} />
          ))}
        </>
      ) : null}

      <TipsCard tips={tips} />

      <Text style={styles.footnote}>
        {monthly
          ? "Your meter is read once a month, so your usage is updated once a month."
          : "Usage is based on the readings recorded for your meter."}
      </Text>
    </ServiceScreenLayout>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      {dashed ? (
        <View style={[styles.legendDash, { borderColor: color }]} />
      ) : (
        <View style={[styles.legendDot, { backgroundColor: color }]} />
      )}
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  loadingBox: { alignItems: "center", gap: 12, paddingVertical: 60 },
  loadingText: { color: COLORS.textDim, fontSize: 14, fontWeight: "600" },
  errorBox: { alignItems: "center", gap: 12, backgroundColor: COLORS.card, borderRadius: 18, padding: 24 },
  errorText: { color: COLORS.danger, fontSize: 14.5, textAlign: "center", fontWeight: "600" },

  chartCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 16,
    gap: 14,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  readoutRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  big: { color: COLORS.text, fontSize: 32, fontWeight: "800" },
  caption: { color: COLORS.textDim, fontSize: 13, marginTop: 1 },
  delta: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  deltaText: { fontSize: 12, fontWeight: "800" },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 14, justifyContent: "center" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendDash: { width: 16, height: 0, borderTopWidth: 1.5, borderStyle: "dashed" },
  legendText: { color: COLORS.textDim, fontSize: 12 },
  hint: { color: COLORS.textFaint, fontSize: 12, textAlign: "center", marginTop: -4 },

  stats: { flexDirection: "row", gap: 10 },
  section: { color: COLORS.text, fontSize: 17, fontWeight: "800", marginTop: 4 },
  footnote: { color: COLORS.textFaint, fontSize: 12, textAlign: "center", lineHeight: 17 },
}));
