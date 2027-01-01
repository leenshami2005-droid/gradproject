import AccountView, { Option } from "../../account/components/AccountView";

export default function VeterinarianAccountView({ openClinic, openHelp, ...props }) {
  return <AccountView {...props} role="طبيب بيطري">
    <Option icon="clinic" label="إدارة العيادة" onPress={openClinic} />
    <Option icon="paw" label="مساعداتي" onPress={openHelp} />
  </AccountView>;
}
