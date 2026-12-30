import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import AppButton from "../../components/common/AppButton";
import AccountSummaryCard from "../../components/services/AccountSummaryCard";
import FormField from "../../components/services/FormField";
import Notice from "../../components/services/Notice";
import OwnerOnly from "../../components/services/OwnerOnly";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import SuccessView from "../../components/services/SuccessView";
import SummaryRows from "../../components/services/SummaryRows";
import { themed, useColors } from "../../constants/theme";
import {
  MAX_CREDIT_PURCHASE,
  MIN_PAYMENT,
  PAYMENT_METHODS,
  QUICK_CREDIT_AMOUNTS,
} from "../../constants/serviceOptions";
import { customerStore, useCustomerStore } from "../../services/customerStore";
import { createPayment } from "../../services/customerApi";
import { PaymentMethod, PaymentResult } from "../../types/services.types";
import { round2, totalOutstanding } from "../../utils/billing";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDateTime } from "../../utils/formatDateTime";
import { formatPhone, isValidPhone, normalizePhone, parseAmount } from "../../utils/validation";

type Step = "form" | "review" | "success";
type Errors = { amount?: string; method?: string; payer?: string };

function MakePaymentFlow() {
  const styles = useStyles();
  const COLORS = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ amount?: string }>();
  const { customer, bills } = useCustomerStore();

  const prepaid = customer.accountType === "prepaid";
  const outstanding = totalOutstanding(bills);

  const [step, setStep] = useState<Step>("form");
  const [amountText, setAmountText] = useState(() => (typeof params.amount === "string" ? params.amount : ""));
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [payer, setPayer] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<PaymentResult | null>(null);

  const amount = parseAmount(amountText);
  const amountValid = Number.isFinite(amount) && amount > 0;
  const methodOption = PAYMENT_METHODS.find((m) => m.id === method);
  const isMobileMoney = methodOption?.prefixes !== undefined;
  const creditPreview = prepaid && amountValid ? round2(amount / customer.tariffPerM3) : 0;

  const screenTitle = prepaid ? "Buy Water Credit" : "Pay Bill";

  const selectMethod = (id: PaymentMethod) => {
    setMethod(id);
    setErrors((e) => ({ ...e, method: undefined, payer: undefined }));
    const opt = PAYMENT_METHODS.find((m) => m.id === id);
    if (opt?.prefixes) {
      setPayer(opt.prefixes.includes(customer.phone.slice(0, 2)) ? customer.phone : "");
    } else {
      setPayer("");
    }
  };

  const validate = (): boolean => {
    const next: Errors = {};

    if (!amountValid) next.amount = "Enter an amount greater than zero.";
    else if (amount < MIN_PAYMENT) next.amount = `The minimum payment is ${formatCurrency(MIN_PAYMENT)}.`;
    else if (prepaid && amount > MAX_CREDIT_PURCHASE)
      next.amount = `The maximum single purchase is ${formatCurrency(MAX_CREDIT_PURCHASE)}.`;
    else if (!prepaid && outstanding <= 0) next.amount = "You have no outstanding bill to pay.";
    else if (!prepaid && amount > outstanding)
      next.amount = `The amount cannot be more than your outstanding balance (${formatCurrency(outstanding)}).`;

    if (!method) next.method = "Choose a payment method.";
    else if (isMobileMoney) {
      const digits = normalizePhone(payer);
      if (!isValidPhone(digits)) next.payer = "Enter a valid 9-digit mobile money number.";
      else if (methodOption?.prefixes && !methodOption.prefixes.includes(digits.slice(0, 2)))
        next.payer = `That number does not look like a ${methodOption.label} number.`;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goReview = () => {
    setFailure(null);
    if (validate()) setStep("review");
  };

  const confirm = async () => {
    if (!method) return;
    setBusy(true);
    setFailure(null);
    try {
      const kind = prepaid ? "credit" : "bill";
      const res = await createPayment({
        amount,
        method,
        kind,
        payerNumber: isMobileMoney ? normalizePhone(payer) : undefined,
      });
      if (res.status === "failed") {
        setFailure(res.message ?? "The payment was not completed.");
        return;
      }
      await customerStore.refresh();
      setResult(res);
      setStep("success");
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "The payment could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  /* ------------------------------ Success ------------------------------ */
  if (step === "success" && result && methodOption) {
    const confirmed = result.status === "completed";
    const rows = [
      { label: "Amount", value: formatCurrency(amount), strong: true },
      { label: "Method", value: methodOption.label },
      { label: "Date", value: formatDateTime(result.date) },
      confirmed ? null : { label: "Status", value: "Waiting for confirmation" },
      confirmed && prepaid ? { label: "Water credit added", value: `${result.creditM3 ?? 0} m³` } : null,
      confirmed && prepaid ? { label: "New credit balance", value: `${customer.waterCreditM3} m³` } : null,
      confirmed && !prepaid ? { label: "Remaining balance", value: formatCurrency(outstanding) } : null,
    ].filter((r): r is { label: string; value: string; strong?: boolean } => r !== null);

    return (
      <ServiceScreenLayout title={screenTitle} subtitle="Payment complete" onBack={() => router.replace("/services")}>
        <SuccessView
          title={
            confirmed
              ? prepaid
                ? "Credit purchase complete"
                : "Payment complete"
              : "Payment started"
          }
          message={
            confirmed
              ? prepaid
                ? "Your water credit has been added to your account."
                : "Your payment has been applied to your account."
              : result.message ?? "We are waiting for your payment provider to confirm. Your balance will update once it is confirmed."
          }
          referenceLabel="TRANSACTION REFERENCE"
          reference={result.reference}
          extra={result.token ? { label: "WATER CREDIT TOKEN", value: result.token } : undefined}
          rows={rows}
          primaryLabel="Back to Services"
          onPrimary={() => router.replace("/services")}
          secondaryLabel={prepaid ? "View purchases" : "View bills"}
          onSecondary={() => router.replace("/service/view-bills")}
        />
      </ServiceScreenLayout>
    );
  }

  /* ------------------------------ Review ------------------------------- */
  if (step === "review" && methodOption) {
    return (
      <ServiceScreenLayout
        title="Payment summary"
        subtitle="Check the details before you confirm"
        busyMessage={busy ? "Processing your payment…" : null}
        onBack={() => setStep("form")}
      >
        {failure ? <Notice tone="danger">{`Payment failed. ${failure}`}</Notice> : null}

        <SummaryRows
          title="Payment summary"
          rows={[
            { label: "Account holder", value: customer.fullName },
            { label: "Account number", value: customer.accountNumber },
            { label: "Meter number", value: customer.meterNumber },
            { label: "Payment type", value: prepaid ? "Water credit purchase" : "Bill payment" },
            { label: "Method", value: methodOption.label },
            ...(isMobileMoney ? [{ label: "Paying from", value: formatPhone(normalizePhone(payer)) }] : []),
            ...(prepaid ? [{ label: "Water credit", value: `≈ ${creditPreview} m³` }] : []),
            { label: "Fee", value: formatCurrency(0) },
            { label: "Total", value: formatCurrency(amount), strong: true },
          ]}
        />

        <View style={{ gap: 10 }}>
          <AppButton label={failure ? "Try again" : "Confirm payment"} onPress={confirm} loading={busy} />
          <AppButton label="Edit details" variant="outline" onPress={() => setStep("form")} disabled={busy} />
        </View>
      </ServiceScreenLayout>
    );
  }

  /* ------------------------------- Form -------------------------------- */
  return (
    <ServiceScreenLayout title={screenTitle} subtitle={prepaid ? "Prepaid water credit" : "Postpaid bill payment"}>
      <AccountSummaryCard customer={customer} />

      {prepaid ? (
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Current water credit</Text>
          <Text style={styles.balanceValue}>{customer.waterCreditM3} m³</Text>
          <Text style={styles.balanceNote}>
            Credit purchases are separate from bill payments. Tariff: {formatCurrency(customer.tariffPerM3)} per m³.
          </Text>
        </View>
      ) : (
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Outstanding balance</Text>
          <Text style={[styles.balanceValue, outstanding > 0 && { color: COLORS.danger }]}>
            {formatCurrency(outstanding)}
          </Text>
          {outstanding <= 0 ? <Text style={styles.balanceNote}>You have no outstanding bills.</Text> : null}
        </View>
      )}

      {/* Amount */}
      <View style={{ gap: 10 }}>
        <FormField
          label={prepaid ? "Amount to spend on credit" : "Amount to pay"}
          prefix="ZMW"
          value={amountText}
          onChangeText={(v) => {
            setAmountText(v.replace(/[^0-9.]/g, ""));
            setErrors((e) => ({ ...e, amount: undefined }));
          }}
          keyboardType="decimal-pad"
          placeholder="0.00"
          error={errors.amount}
          hint={prepaid && creditPreview > 0 ? `You will receive about ${creditPreview} m³ of water credit.` : undefined}
        />

        <View style={styles.chips}>
          {prepaid
            ? QUICK_CREDIT_AMOUNTS.map((v) => (
                <Chip key={v} label={`K${v}`} onPress={() => setAmountText(String(v))} />
              ))
            : outstanding > 0 && (
                <>
                  <Chip label="Full balance" onPress={() => setAmountText(String(outstanding))} />
                  {outstanding >= 2 ? (
                    <Chip label="Half" onPress={() => setAmountText(String(round2(outstanding / 2)))} />
                  ) : null}
                </>
              )}
        </View>
      </View>

      {/* Method */}
      <View style={{ gap: 10 }}>
        <Text style={styles.sectionTitle}>Payment method</Text>
        {PAYMENT_METHODS.map((m) => {
          const selected = m.id === method;
          return (
            <Pressable
              key={m.id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => selectMethod(m.id)}
              style={[styles.method, selected && styles.methodSelected]}
            >
              <Image source={m.logo} style={styles.methodLogo} accessibilityIgnoresInvertColors />
              <View style={{ flex: 1 }}>
                <Text style={styles.methodLabel}>{m.label}</Text>
                <Text style={styles.methodDesc}>{m.description}</Text>
              </View>
              <View style={[styles.radio, selected && styles.radioOn]}>
                {selected ? <View style={styles.radioDot} /> : null}
              </View>
            </Pressable>
          );
        })}
        {errors.method ? <Text style={styles.error}>{errors.method}</Text> : null}
      </View>

      {isMobileMoney ? (
        <FormField
          label={`${methodOption?.label} number`}
          prefix="+260"
          value={payer}
          onChangeText={(v) => {
            setPayer(v.replace(/[^0-9+ ]/g, ""));
            setErrors((e) => ({ ...e, payer: undefined }));
          }}
          keyboardType="phone-pad"
          placeholder={`${methodOption?.prefixes?.[0]} 123 4567`}
          maxLength={13}
          error={errors.payer}
          hint="Enter the number of your mobile money wallet."
        />
      ) : null}

      <AppButton label="Continue" onPress={goReview} />
    </ServiceScreenLayout>
  );
}

function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}>
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  balanceCard: { backgroundColor: COLORS.infoBg, borderRadius: 18, padding: 16, gap: 2 },
  balanceLabel: { color: COLORS.textDim, fontSize: 13, fontWeight: "700" },
  balanceValue: { color: COLORS.primaryDark, fontSize: 28, fontWeight: "800" },
  balanceNote: { color: COLORS.textDim, fontSize: 12.5, marginTop: 4, lineHeight: 18 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.primaryInk,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chipText: { color: COLORS.primaryInk, fontSize: 13.5, fontWeight: "800" },
  sectionTitle: { color: COLORS.text, fontSize: 15.5, fontWeight: "800" },
  method: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 12,
  },
  methodSelected: { borderColor: COLORS.primaryInk, backgroundColor: COLORS.softBg },
  methodLogo: { width: 48, height: 48, borderRadius: 12 },
  methodLabel: { color: COLORS.text, fontSize: 14.5, fontWeight: "800" },
  methodDesc: { color: COLORS.textDim, fontSize: 12.5, marginTop: 1 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.textFaint,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { borderColor: COLORS.primaryInk },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  error: { color: COLORS.danger, fontSize: 12.5, fontWeight: "600" },
}));

export default function MakePaymentScreen() {
  return (
    <OwnerOnly title="Make Payment" action="make payments">
      <MakePaymentFlow />
    </OwnerOnly>
  );
}
