import { useState } from "react";
import SectionAction from "../../veterinarian/components/SectionAction";
import * as service from "../services/communityService";
import CommunityContactSettingsModal from "./CommunityContactSettingsModal";

export default function CommunitySettings({ uid }) {
  const [visible, show] = useState(false);
  return (
    <>
      <SectionAction label="إعدادات التواصل عبر المنشورات" onPress={() => show(true)} />
      {visible && (
        <CommunityContactSettingsModal visible uid={uid} service={service} onClose={() => show(false)} />
      )}
    </>
  );
}
