import { useState } from "react";
import * as service from "../services/communityService";
import CommunityContactSettingsModal from "./CommunityContactSettingsModal";

export default function CommunitySettings({ uid, Entry }) {
  const [visible, show] = useState(false);
  return (
    <>
      <Entry icon="chat" label="إعدادات التواصل عبر المنشورات" onPress={() => show(true)} />
      {visible && (
        <CommunityContactSettingsModal visible uid={uid} service={service} onClose={() => show(false)} />
      )}
    </>
  );
}
