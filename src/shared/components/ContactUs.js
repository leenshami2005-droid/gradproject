import { useState } from "react";
import { Pressable, Linking, Alert } from "react-native";
import { channels, support } from "../../config/support";
import { styles } from "../theme/rifqTheme";
import Sheet from "./Sheet";
import LineIcon from "./LineIcon";
import Copy from "./Copy";
import Button from "./Button";

export default function ContactUs() {
  const [open, set] = useState(false);
  const links = channels(support);
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => set(true)} style={[styles.card, styles.row]}>
        <LineIcon name="headset" />
        <Copy bold>تواصل معنا</Copy>
      </Pressable>
      {open && (
        <Sheet close={() => set(false)}>
          <Copy bold style={styles.heading}>
            إدارة رفق والدعم الفني
          </Copy>
          {!links.length && <Copy>قنوات التواصل غير متاحة حالياً.</Copy>}
          {links.map(([label, url]) => (
            <Button
              key={label}
              label={label}
              onPress={() => Linking.openURL(url).catch(() => Alert.alert("تعذّر فتح وسيلة التواصل."))}
            />
          ))}
        </Sheet>
      )}
    </>
  );
}
