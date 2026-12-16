import { useContext, useState } from "react";
import { View } from "react-native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import { styles as theme } from "../../../shared/theme/rifqTheme";
import { AdoptionContext } from "../context/AdoptionContext";
import { ageLabel, listingFields, listingLabels } from "../utils/adoption";
import { AnimalImage, errorText, ui } from "./AdoptionUI";

export function ListingDetails({ listing }) {
  return (
    <View style={[ui.card, ui.rightAligned]}>
      <AnimalImage url={listing.imageUrl} large />
      <Copy style={ui.badge}>{listingLabels[listing.status]}</Copy>
      <Copy bold style={theme.heading}>{listing.name}</Copy>
      <Copy>{listing.type} · {ageLabel(listing.ageMonths)} · {listing.gender}</Copy>
      <Copy>{listing.description}</Copy>
      <Copy style={theme.muted}>المنطقة · {listing.area}</Copy>
    </View>
  );
}

const prompts = {
  adopted: "هل تؤكد إتمام التبني؟ لن تتمكن من إعادة فتح الإعلان.",
  hidden: "هل تريد إخفاء الإعلان ورفض الطلبات المعلّقة؟",
  available: "هل تريد إلغاء الحجز وإتاحة الحيوان للتبني مجددًا؟",
};

export function OwnerActions({ listing, id, navigation, inline = false }) {
  const { changeListing } = useContext(AdoptionContext);
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function edit() {
    const fields = listingFields(listing);
    navigation.navigate("AdoptionForm", { id, fields: { ...fields, ageMonths: String(fields.ageMonths) } });
  }

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await changeListing(id, next, "", listing.status);
      setNext("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (next) {
    return (
      <View style={ui.card}>
        <Copy bold>{prompts[next]}</Copy>
        {!!error && <Copy style={theme.error}>{error}</Copy>}
        <Button label="تأكيد" disabled={busy} onPress={confirm} />
        <Button label="رجوع" tone="gold" style={ui.gold} disabled={busy} onPress={() => setNext("")} />
      </View>
    );
  }
  return (
    <View style={theme.stack}>
      {!inline && <Button label="الطلبات الواردة" tone="gold" style={ui.gold}
        onPress={() => navigation.push("ListingRequests", { listingId: id, name: listing.name })} />}
      {!inline && listing.status === "available" && <>
        <Button label="تعديل الإعلان" onPress={edit} />
        <Button label="إخفاء الإعلان" tone="gold" style={ui.gold} onPress={() => setNext("hidden")} />
      </>}
      {listing.status === "reserved" &&
        <Button label="إلغاء الحجز وإعادة الإعلان" tone="gold" style={ui.gold} onPress={() => setNext("available")} />}
      {["available", "reserved"].includes(listing.status) &&
        <Button label="تم التبني" onPress={() => setNext("adopted")} />}
    </View>
  );
}
