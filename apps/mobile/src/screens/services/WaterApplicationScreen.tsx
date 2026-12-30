import { useRouter } from "expo-router";
import OwnerOnly from "../../components/services/OwnerOnly";
import { applicationsApi } from "../../services/applicationsApi";
import { useCustomerStore } from "../../services/customerStore";
import ApplicationsScreen from "../applications/ApplicationsScreen";

const api = applicationsApi();

/** For signed-in customers. People without an account use /apply. */
export default function WaterApplicationScreen() {
  const router = useRouter();
  const { customer } = useCustomerStore();
  return (
    <OwnerOnly title="Water Application" action="apply for water services">
      <ApplicationsScreen
        api={api}
        known={{ fullName: customer.fullName, phone: customer.phone, email: customer.email, accountNumber: customer.accountNumber }}
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/services"))}
      />
    </OwnerOnly>
  );
}
