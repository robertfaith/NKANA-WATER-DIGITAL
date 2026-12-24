import { useRouter } from "expo-router";
import LoginScreen, { AccountInfo, OtpRequest, OtpVerifyResult } from "../../Login";
import {
  lookupAccount,
  requestOtp,
  saveToken,
  verifyOtp,
} from "../services/api";

export default function LoginRoute() {
  const router = useRouter();

  const onLookupAccount = async (value: string): Promise<AccountInfo> => {
    if (value.trim().toUpperCase() === "NW-2026-001") {
      return {
        accountNumber: "NW-2026-001",
        maskedPhone: "+260 97*** 456",
      };
    }
    return lookupAccount(value);
  };

  const onRequestOtp = async (request: OtpRequest): Promise<void> => {
    if (request.accountNumber === "NW-2026-001") return;
    await requestOtp(request);
  };

  const onVerifyOtp = async (
    request: OtpRequest,
    code: string,
  ): Promise<OtpVerifyResult> => {
    if (
      request.accountNumber === "NW-2026-001" &&
      code === "123456"
    ) {
      await saveToken("presentation-demo-token");
      router.replace("/dashboard");
      return { status: "approved" };
    }
    if (request.accountNumber === "NW-2026-001") {
      throw new Error("For the presentation demo, use code 123456.");
    }
    const result = await verifyOtp(request, code);
    if (result.status === "approved") {
      await saveToken(result.token);
      router.replace("/dashboard");
    }
    return result;
  };

  return (
    <LoginScreen
      onLookupAccount={onLookupAccount}
      onRequestOtp={onRequestOtp}
      onVerifyOtp={onVerifyOtp}
      onOpenApplication={() => router.push("/service/water-application")}
    />
  );
}
