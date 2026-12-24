import { useEffect, useRef, useState } from "react";
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputInstance,
  TextInputKeyPressEvent,
  TouchableOpacity,
  View,
} from "react-native";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type AccessMethod = "registered" | "update" | "tenant";

type Step = "account" | "options" | "phone" | "verify" | "otp" | "pending";

export interface AccountInfo {
  accountNumber: string; // e.g. NW-2026-001
  maskedPhone: string | null; // e.g. +260 97****456, null if none registered
}

export interface OtpRequest {
  accountNumber: string;
  method: AccessMethod;
  phone?: string; // 9 digits, only for "update" and "tenant"
}

export interface OtpVerifyResult {
  // "approved": the parent app has stored the session and can navigate.
  // "pending": tenant request is waiting for approval.
  status: "approved" | "pending";
}

interface LoginScreenProps {
  /** Look up a meter or account number. Throw if it does not exist. */
  onLookupAccount: (meterOrAccount: string) => Promise<AccountInfo>;
  /** Send an OTP. The server decides which number receives it. */
  onRequestOtp: (req: OtpRequest) => Promise<void>;
  /** Verify the code. On "approved" the parent stores the token and navigates. */
  onVerifyOtp: (req: OtpRequest, code: string) => Promise<OtpVerifyResult>;
  /** Optional: opens the water application (new connection) screen. */
  onOpenApplication?: () => void;
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const COLORS = {
  bg: "#EAF4FD",
  card: "#FFFFFF",
  primary: "#0B5ED7",
  primaryDark: "#0A3D91",
  green: "#1E9E4A",
  text: "#0F2A4A",
  textDim: "#51667F",
  textFaint: "#93A4B8",
  border: "#C9DBEE",
  fieldBg: "#F5F9FE",
  danger: "#C62828",
  ctaText: "#FFFFFF",
};

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const EMPTY_OTP = Array(OTP_LENGTH).fill("") as string[];

const OPTIONS: { key: AccessMethod; title: string; detail: string }[] = [
  {
    key: "registered",
    title: "Use registered mobile number",
    detail: "We send a code to the number on this account.",
  },
  {
    key: "update",
    title: "Register / update your number",
    detail: "Add or change the mobile number for this account.",
  },
  {
    key: "tenant",
    title: "Request access as tenant / user",
    detail: "Ask the account holder to approve you.",
  },
];

const digitsOnly = (v: string) => v.replace(/\D/g, "");

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function LoginScreen({
  onLookupAccount,
  onRequestOtp,
  onVerifyOtp,
  onOpenApplication,
}: LoginScreenProps) {
  const [step, setStep] = useState<Step>("account");
  const [meter, setMeter] = useState("");
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [method, setMethod] = useState<AccessMethod>("registered");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState<string[]>(EMPTY_OTP);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otpRefs = useRef<(TextInputInstance | null)[]>([]);

  const phoneValid = phone.length === 9;
  const otpComplete = otp.every((d) => d.length === 1);

  // Resend countdown
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendSeconds]);

  const request = (): OtpRequest => ({
    accountNumber: account!.accountNumber,
    method,
    phone: method === "registered" ? undefined : phone,
  });

  const go = (next: Step) => {
    setError(null);
    setStep(next);
  };

  /* ---------------------------- Step 1 ---------------------------- */
  const handleLookup = async () => {
    setError(null);
    const value = meter.trim().toUpperCase();
    if (value.length < 3) return setError("Enter your meter or account number.");
    try {
      setLoading(true);
      const info = await onLookupAccount(value);
      setAccount(info);
      setMethod(info.maskedPhone ? "registered" : "update");
      setStep("options");
    } catch {
      setError("We could not find that account. Check the number and try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------------- Step 2 ---------------------------- */
  const handleOptionContinue = () => {
    if (method === "registered") go("verify");
    else go("phone");
  };

  /* ------------------------ Send / resend OTP ---------------------- */
  const handleSendOtp = async () => {
    setError(null);
    if (method !== "registered" && !phoneValid) {
      return setError("Enter a valid 9-digit mobile number.");
    }
    try {
      setLoading(true);
      await onRequestOtp(request());
      setOtp(EMPTY_OTP);
      setResendSeconds(RESEND_SECONDS);
      setStep("otp");
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------------- Verify ---------------------------- */
  const handleVerifyOtp = async () => {
    setError(null);
    if (!otpComplete) return setError("Enter the full 6-digit code.");
    try {
      setLoading(true);
      const result = await onVerifyOtp(request(), otp.join(""));
      if (result.status === "pending") setStep("pending");
      // "approved": parent navigates to the dashboard.
    } catch (e) {
      setError(e instanceof Error ? e.message : "That code did not match or has expired. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (value: string, index: number) => {
    const clean = digitsOnly(value);

    // Paste or SMS autofill of the whole code
    if (clean.length > 1) {
      const next = [...EMPTY_OTP];
      clean
        .slice(0, OTP_LENGTH)
        .split("")
        .forEach((d, i) => (next[i] = d));
      setOtp(next);
      otpRefs.current[Math.min(clean.length, OTP_LENGTH) - 1]?.focus();
      return;
    }

    const next = [...otp];
    next[index] = clean;
    setOtp(next);
    if (clean && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyPress = (
    e: TextInputKeyPressEvent,
    index: number,
  ) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const restart = () => {
    setStep("account");
    setMeter("");
    setAccount(null);
    setPhone("");
    setOtp(EMPTY_OTP);
    setError(null);
  };

  const back = () => {
    if (step === "options") restart();
    else if (step === "phone" || step === "verify") go("options");
    else if (step === "otp") go(method === "registered" ? "verify" : "phone");
  };

  const showBack = step !== "account" && step !== "pending";

  const titles: Record<Step, string> = {
    account: "Welcome to My Nkana Water",
    options: "Account found",
    phone: method === "tenant" ? "Your mobile number" : "Register your number",
    verify: "Verify your number",
    otp: "Enter your code",
    pending: "Request sent",
  };

  const subtitles: Record<Step, string> = {
    account: "Please enter your Meter Number to Proceed",
    options: "Choose how you want to access this account.",
    phone:
      method === "tenant"
        ? "We will send a code to confirm this number, then ask the account holder to approve you."
        : "We will send a code to confirm this number.",
    verify: "We will send a one-time code to the number on this account.",
    otp: "",
    pending: "",
  };

  return (
    <ImageBackground
      source={require("../mobile/assets/water-bg.png")}
      style={styles.flex}
      resizeMode="cover"
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        >
          <View style={styles.card}>
            {showBack && (
              <TouchableOpacity onPress={back} style={styles.backBtn}>
                <Text style={styles.backText}>‹ Back</Text>
              </TouchableOpacity>
            )}

            <View style={styles.logoRing}>
              <Image
                source={require("./assets/NkanaLogo.png")}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.title}>{titles[step]}</Text>
            {subtitles[step] !== "" && (
              <Text style={styles.subtitle}>{subtitles[step]}</Text>
            )}

            {/* ------------------------ 1. ACCOUNT ------------------------ */}
            {step === "account" && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Meter / Account Number"
                  placeholderTextColor={COLORS.textFaint}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  value={meter}
                  onChangeText={setMeter}
                  onSubmitEditing={handleLookup}
                  returnKeyType="go"
                />
                <ErrorText message={error} />
                <PrimaryButton
                  label="Continue"
                  busyLabel="Checking…"
                  loading={loading}
                  onPress={handleLookup}
                />
                <View style={styles.demoHint}>
                  <Text style={styles.demoHintTitle}>Presentation demo</Text>
                  <Text style={styles.demoHintText}>
                    Account: NW-2026-001{"\n"}Demo OTP: 123456
                  </Text>
                </View>
              </>
            )}

            {/* ------------------------ 2. OPTIONS ------------------------ */}
            {step === "options" && account && (
              <>
                <Text style={styles.accountTag}>
                  Water Account {account.accountNumber}
                </Text>

                {OPTIONS.map((opt) => {
                  const disabled =
                    opt.key === "registered" && !account.maskedPhone;
                  const selected = method === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      disabled={disabled}
                      onPress={() => setMethod(opt.key)}
                      style={[
                        styles.option,
                        selected && styles.optionSelected,
                        disabled && styles.optionDisabled,
                      ]}
                    >
                      <View style={styles.optionBody}>
                        <Text style={styles.optionTitle}>
                          {opt.key === "registered" && account.maskedPhone
                            ? `Use registered mobile (${account.maskedPhone})`
                            : opt.title}
                        </Text>
                        <Text style={styles.optionDetail}>
                          {disabled
                            ? "No mobile number is registered on this account."
                            : opt.detail}
                        </Text>
                      </View>
                      <View
                        style={[styles.radio, selected && styles.radioSelected]}
                      >
                        {selected && <View style={styles.radioDot} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}

                <ErrorText message={error} />
                <PrimaryButton
                  label="Continue"
                  loading={false}
                  onPress={handleOptionContinue}
                />
              </>
            )}

            {/* --------------------- 2b. ENTER PHONE ---------------------- */}
            {step === "phone" && (
              <>
                <PhoneField
                  value={phone}
                  onChange={(v) => setPhone(digitsOnly(v))}
                />
                <ErrorText message={error} />
                <PrimaryButton
                  label="Send code"
                  busyLabel="Sending…"
                  loading={loading}
                  onPress={handleSendOtp}
                />
              </>
            )}

            {/* ----------------- 3. VERIFY REGISTERED NUMBER -------------- */}
            {step === "verify" && account && (
              <>
                <Text style={styles.bigPhone}>{account.maskedPhone}</Text>
                <ErrorText message={error} />
                <PrimaryButton
                  label="Send code"
                  busyLabel="Sending…"
                  loading={loading}
                  onPress={handleSendOtp}
                />
              </>
            )}

            {/* --------------------------- 4. OTP -------------------------- */}
            {step === "otp" && (
              <>
                <Text style={styles.subtitle}>
                  Enter the 6-digit code sent to{" "}
                  <Text style={styles.bold}>
                    {method === "registered"
                      ? account?.maskedPhone
                      : `+260 ${phone}`}
                  </Text>
                </Text>

                <View style={styles.otpRow}>
                  {otp.map((digit, i) => (
                    <TextInput
                      key={i}
                      ref={(r) => {
                        otpRefs.current[i] = r;
                      }}
                      style={styles.otpBox}
                      keyboardType="number-pad"
                      textContentType="oneTimeCode"
                      autoComplete="sms-otp"
                      value={digit}
                      onChangeText={(v) => handleOtpChange(v, i)}
                      onKeyPress={(e) => handleOtpKeyPress(e, i)}
                    />
                  ))}
                </View>

                <View style={styles.resendRow}>
                  <Text style={styles.resendLabel}>
                    Didn&apos;t receive the code?
                  </Text>
                  {resendSeconds > 0 ? (
                    <Text style={styles.resendTimer}>
                      Resend in {resendSeconds}s
                    </Text>
                  ) : (
                    <TouchableOpacity
                      onPress={handleSendOtp}
                      disabled={loading}
                    >
                      <Text style={styles.resendActive}>Resend code</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <ErrorText message={error} />
                <PrimaryButton
                  label="Verify & log in"
                  busyLabel="Verifying…"
                  loading={loading}
                  onPress={handleVerifyOtp}
                />
              </>
            )}

            {/* -------------------- TENANT: PENDING ----------------------- */}
            {step === "pending" && (
              <>
                <Text style={styles.subtitle}>
                  Your number is verified. The account holder has been asked
                  to approve your access. You will get an SMS when it is
                  approved.
                </Text>
                <PrimaryButton
                  label="Back to start"
                  loading={false}
                  onPress={restart}
                />
              </>
            )}
          </View>

          {step === "account" && (
            <TouchableOpacity
              style={styles.tile}
              onPress={onOpenApplication}
              disabled={!onOpenApplication}
            >
              <Text style={styles.tileIcon}>🚰</Text>
              <Text style={styles.tileText}>Water Application</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          © 2026 Nkana Water Ltd. All Rights Reserved.
        </Text>
      </View>
    </ImageBackground>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <Text style={styles.errorText}>{message}</Text>;
}

function PrimaryButton({
  label,
  busyLabel,
  loading,
  onPress,
}: {
  label: string;
  busyLabel?: string;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.cta, loading && styles.ctaDisabled]}
      disabled={loading}
      onPress={onPress}
    >
      <Text style={styles.ctaText}>{loading ? busyLabel ?? label : label}</Text>
    </TouchableOpacity>
  );
}

function PhoneField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={styles.phoneField}>
      <View style={styles.cc}>
        <Text style={styles.ccText}>🇿🇲 +260</Text>
      </View>
      <TextInput
        style={styles.phoneInput}
        placeholder="97 123 4567"
        placeholderTextColor={COLORS.textFaint}
        keyboardType="number-pad"
        maxLength={9}
        value={value}
        onChangeText={onChange}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 110,
    paddingBottom: 24,
    flexGrow: 1,
  },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 40,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 32,
    shadowColor: "#0A3D91",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  logoRing: {
    alignSelf: "center",
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 3,
    borderColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  logo: { width: 70, height: 70 },
  logoEmoji: { fontSize: 36 },
  backBtn: { alignSelf: "flex-start", marginBottom: 8 },
  backText: { color: COLORS.primary, fontWeight: "700", fontSize: 15 },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.green,
    textAlign: "center",
    marginTop: 6,
  },
  subtitle: {
    fontSize: 14.5,
    color: COLORS.primary,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 21,
    marginTop: 14,
    marginBottom: 22,
  },
  bold: { color: COLORS.text, fontWeight: "700" },

  input: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 18,
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },

  demoHint: {
    marginTop: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BFD6EE",
    backgroundColor: "#F1F7FD",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  demoHintTitle: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 3,
  },
  demoHintText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
  },

  accountTag: {
    alignSelf: "flex-start",
    backgroundColor: "#E3F0FF",
    color: COLORS.primaryDark,
    fontWeight: "700",
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 12,
    marginBottom: 14,
    overflow: "hidden",
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    backgroundColor: COLORS.fieldBg,
  },
  optionSelected: { borderColor: COLORS.primary, backgroundColor: "#EAF3FF" },
  optionDisabled: { opacity: 0.45 },
  optionBody: { flex: 1, paddingRight: 10 },
  optionTitle: { fontSize: 14.5, fontWeight: "700", color: COLORS.text },
  optionDetail: { fontSize: 12.5, color: COLORS.textDim, marginTop: 2 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.textFaint,
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: { borderColor: COLORS.primary },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  phoneField: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
  },
  cc: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRightWidth: 1.5,
    borderRightColor: COLORS.border,
  },
  ccText: { color: COLORS.text, fontWeight: "600", fontSize: 15 },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "600",
  },

  bigPhone: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.text,
    textAlign: "center",
    marginVertical: 8,
  },

  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  otpBox: {
    width: 44,
    height: 54,
    borderRadius: 12,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    color: COLORS.text,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },

  resendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  resendLabel: { fontSize: 13.5, color: COLORS.textDim },
  resendTimer: { fontSize: 13.5, color: COLORS.textFaint, fontWeight: "700" },
  resendActive: { fontSize: 13.5, color: COLORS.primary, fontWeight: "700" },

  cta: {
    marginTop: 28,
    paddingVertical: 20,
    borderRadius: 16,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.green,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  ctaDisabled: { opacity: 0.5 },
  ctaText: { color: COLORS.ctaText, fontWeight: "700", fontSize: 16 },

  errorText: { color: COLORS.danger, fontSize: 13, marginTop: 12 },

  tile: {
    alignSelf: "flex-start",
    marginTop: 40,
    width: "46%",
    height: 140,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  tileIcon: { fontSize: 28, marginBottom: 12 },
  tileText: { fontSize: 15.5, fontWeight: "700", color: COLORS.text },

  footer: {
    backgroundColor: COLORS.primary,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  footerText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "700" },
});
