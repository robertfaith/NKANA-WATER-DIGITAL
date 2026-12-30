import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import AppButton from "../../components/common/AppButton";
import FormField from "../../components/services/FormField";
import Notice from "../../components/services/Notice";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import { themed } from "../../constants/theme";
import { confirmApplicantCode, requestApplicantCode } from "../../services/applicationsApi";
import { formatPhone, isValidPhone, normalizePhone } from "../../utils/validation";

const WAIT_SECONDS = 60;

/** People without an account prove their number first, so only they can follow the application. */
export default function ConfirmPhone({ onBack, onConfirmed }: { onBack: () => void; onConfirmed: (token: string, phone: string) => Promise<void> }) {
  const styles = useStyles();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const send = () => {
    if (!isValidPhone(phone)) return setError("Enter a valid 9-digit mobile number.");
    void run(async () => {
      await requestApplicantCode(normalizePhone(phone));
      setCode("");
      setSent(true);
      setWait(WAIT_SECONDS);
    });
  };
  const confirm = () => {
    if (code.length !== 6) return setError("Enter the 6-digit code.");
    void run(async () => {
      const number = normalizePhone(phone);
      const { token } = await confirmApplicantCode(number, code);
      await onConfirmed(token, number);
    });
  };

  return (
    <ServiceScreenLayout title="Water Application" subtitle="You do not need an account" onBack={sent ? () => { setSent(false); setError(null); } : onBack}>
      <View style={styles.card}>
        <Text style={styles.heading}>{sent ? "Enter your code" : "What is your mobile number?"}</Text>
        <Text style={styles.text}>
          {sent
            ? `We sent a 6-digit code to ${formatPhone(phone)}.`
            : "We send a code to confirm it. Use the same number later to see your application again."}
        </Text>
        {sent ? (
          <FormField label="6-digit code" value={code} onChangeText={(v) => { setCode(v.replace(/\D/g, "").slice(0, 6)); setError(null); }} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" maxLength={6} autoFocus />
        ) : (
          <FormField label="Mobile number" prefix="+260" value={phone} onChangeText={(v) => { setPhone(v.replace(/[^0-9+ ]/g, "")); setError(null); }} keyboardType="phone-pad" placeholder="97 123 4567" maxLength={13} />
        )}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <AppButton label={sent ? "Continue" : "Send code"} loading={busy} onPress={sent ? confirm : send} />
        {sent ? <AppButton label={wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"} variant="outline" disabled={busy || wait > 0} onPress={send} /> : null}
      </View>
    </ServiceScreenLayout>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 18, padding: 18, gap: 14 },
  heading: { color: COLORS.text, fontSize: 18, fontWeight: "800" },
  text: { color: COLORS.textDim, fontSize: 14, lineHeight: 20 },
}));
