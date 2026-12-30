import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import LoadingScreen from "../../components/common/LoadingScreen";
import { applicantToken } from "../../services/applicantToken";
import { applicationsApi } from "../../services/applicationsApi";
import { smallStorage } from "../../services/smallStorage";
import ApplicationsScreen from "./ApplicationsScreen";
import ConfirmPhone from "./ConfirmPhone";

const PHONE_KEY = "nkana_applicant_phone";

/** For people who have no account yet. */
export default function GuestApplications() {
  const router = useRouter();
  /** undefined while the phone is being asked, null when a number must be confirmed */
  const [guest, setGuest] = useState<{ token: string; phone: string } | null>();

  useEffect(() => {
    void Promise.all([applicantToken.read(), smallStorage.read<string>(PHONE_KEY)]).then(([token, phone]) => setGuest(token && phone ? { token, phone } : null));
  }, []);

  const token = guest?.token;
  const api = useMemo(() => (token ? applicationsApi(token) : null), [token]);
  const forget = useCallback(() => {
    void applicantToken.clear();
    void smallStorage.remove(PHONE_KEY);
    setGuest(null);
  }, []);
  const back = () => router.replace("/");

  if (guest === undefined) return <LoadingScreen />;
  if (!guest || !api)
    return (
      <ConfirmPhone
        onBack={back}
        onConfirmed={async (newToken, phone) => {
          await applicantToken.save(newToken);
          await smallStorage.write(PHONE_KEY, phone);
          setGuest({ token: newToken, phone });
        }}
      />
    );
  return (
    <ApplicationsScreen
      key={token}
      api={api}
      known={{ fullName: "", phone: guest.phone, email: "" }}
      onBack={back}
      guest={{ onExpired: forget, onSignOut: () => { void api.signOut(); forget(); } }}
    />
  );
}
