import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../../config/firebase";
import { View } from "react-native";
import Copy from "../../../shared/components/Copy";
import LineIcon from "../../../shared/components/LineIcon";
import { styles, colors } from "../../../shared/theme/rifqTheme";

export default function AuthorName({ item }) {
  const [allowed, setAllowed] = useState(null);
  useEffect(() => {
    if (!item.authorVerified) return;
    return onSnapshot(doc(db, "badgeBlocks", item.authorId), { includeMetadataChanges: true }, snap => {
      setAllowed(!snap.metadata.fromCache && !snap.data()?.blocked ? item.authorId : null);
    }, () => setAllowed(null));
  }, [item.authorId, item.authorVerified]);
  return <View style={[styles.row, { gap: 5 }]}>
    <Copy bold style={{ flexShrink: 1 }}>{item.authorName}</Copy>
    {item.authorVerified === true && allowed === item.authorId && <>
      <LineIcon name="shield" size={15} />
      <Copy style={{ color: colors.green, fontSize: 12 }}>موثق</Copy>
    </>}
  </View>;
}
