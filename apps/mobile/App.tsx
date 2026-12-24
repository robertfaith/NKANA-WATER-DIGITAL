import { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Platform, StyleSheet, Text, View } from "react-native";

import LoginScreen, {
  AccountInfo,
  OtpRequest,
  OtpVerifyResult,
} from "./Login";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android"
    ? "http://10.0.2.2:4000"
    : "http://localhost:4000")
).replace(/\/$/, "");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

async function apiPost(path: string, body: unknown): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message = isRecord(data)
      ? String(data.message ?? data.error ?? "")
      : typeof data === "string"
        ? data
        : "";
    throw new Error(message || `Request failed (${response.status})`);
  }

  return data;
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [, setToken] = useState<string | null>(null);

  const lookupAccount = async (meterOrAccount: string): Promise<AccountInfo> => {
    const data = await apiPost(
      "/api/auth/lookup",
      { meterOrAccount },
    );
    if (!isRecord(data) || typeof data.accountNumber !== "string") {
      throw new Error("The account lookup response did not include an account number.");
    }

    return {
      accountNumber: data.accountNumber,
      maskedPhone:
        typeof data.maskedPhone === "string" ? data.maskedPhone : null,
    };
  };

  const requestOtp = async (request: OtpRequest): Promise<void> => {
    await apiPost("/api/auth/otp/request", {
      accountNumber: request.accountNumber,
      method: request.method,
      phone: request.phone,
    });
  };

  const verifyOtp = async (
    request: OtpRequest,
    code: string,
  ): Promise<OtpVerifyResult> => {
    const data = await apiPost("/api/auth/otp/verify", {
      accountNumber: request.accountNumber,
      method: request.method,
      phone: request.phone,
      code,
    });
    if (!isRecord(data)) {
      throw new Error("The verification response was invalid.");
    }
    if (typeof data.token === "string") setToken(data.token);
    return {
      status: data.status === "pending" ? "pending" : "approved",
    };
  };

  if (authenticated) {
    return (
      <View style={styles.dashboard}>
        <Text style={styles.title}>Welcome to My Nkana Water</Text>
        <Text style={styles.subtitle}>Your account is authenticated.</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <>
      <LoginScreen
        onLookupAccount={lookupAccount}
        onRequestOtp={requestOtp}
        onVerifyOtp={async (request, code) => {
          const result = await verifyOtp(request, code);
          if (result.status === "approved") setAuthenticated(true);
          return result;
        }}
      />
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  dashboard: {
    flex: 1,
    backgroundColor: "#EAF4FD",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    color: "#0F2A4A",
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitle: {
    color: "#51667F",
    fontSize: 15,
    marginTop: 8,
    textAlign: "center",
  },
});
