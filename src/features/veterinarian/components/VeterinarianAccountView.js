import { RescueInbox } from "../../impact/Confirmations";
import AccountView, { AccountCard, Option } from "../../account/components/AccountView";

export default function VeterinarianAccountView({ openClinic, ...props }) {
  return <AccountView {...props} role="طبيب بيطري">
    <RescueInbox />
    <AccountCard title="إدارة الحساب">
      <Option icon="clinic" label="إدارة العيادة" onPress={openClinic} />
    </AccountCard>
  </AccountView>;
}
