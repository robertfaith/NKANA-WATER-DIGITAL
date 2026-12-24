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

  const onLookupAccount = async (value: string): Promise<AccountInfo> =>
    lookupAccount(value);

  const onRequestOtp = async (request: OtpRequest): Promise<void> => {
    await requestOtp(request);
  };

  const onVerifyOtp = async (
    request: OtpRequest,
    code: string,
  ): Promise<OtpVerifyResult> => {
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
    />
  );
}
