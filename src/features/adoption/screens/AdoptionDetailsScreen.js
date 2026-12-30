import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useCallback, useContext, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { AdoptionContext } from "../context/AdoptionContext";
import { requestLabels } from "../utils/adoption";
import { ListingDetails, OwnerActions } from "../components/ListingDetails";
import { Contact, errorText, Page, ui } from "../components/AdoptionUI";

function ApplicantActions({ listing, id, navigation, user }) {
  const surface = useServiceTheme();
  const { apply } = useContext(AdoptionContext);
  const [open, setOpen] = useState(false);
  const [applicantName, setName] = useState(user.displayName || "");
  const [whatsappNumber, setNumber] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await apply(id, { applicantName, whatsappNumber, message });
      if (navigation.isFocused()) navigation.popTo("Adoption", { screen: "AdoptionRequests" });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={theme.stack}>
      <Contact number={listing.whatsappNumber} />
      {!open ? <Button label="طلب التبني" onPress={() => setOpen(true)} /> : (
        <View style={[ui.card, surface.card]}>
          <FormInput label="الاسم" maxLength={80} value={applicantName} onChangeText={setName} />
          <FormInput label="رقم الواتساب" keyboardType="phone-pad" value={whatsappNumber} onChangeText={setNumber} />
          <FormInput label="لماذا ترغب بالتبني؟" maxLength={400} multiline value={message} onChangeText={setMessage} />
          <Copy style={theme.muted}>سيطّلع صاحب الإعلان على بيانات طلبك ورقم الواتساب.</Copy>
          {!!error && <Copy style={theme.error}>{error}</Copy>}
          <Button label="إرسال الطلب" onPress={submit} disabled={busy} />
        </View>
      )}
    </View>
  );
}

function AdoptionSummary({ listing, id }) {
  const surface = useServiceTheme();
  const { state, watchFeed } = useContext(AdoptionContext);
  const requestId = listing.acceptedRequestId;
  useFocusEffect(useCallback(() => watchFeed("received"), [watchFeed]));

  const requests = state.received.items.filter(request => request.listingId === id);
  const accepted = requests.find(request => request.id === requestId && request.status === "accepted");
  const others = requests.filter(request => request.id !== requestId && request.status !== "accepted");
  const date = listing.updatedAt?.toDate?.().toLocaleDateString("ar-JO", {
    day: "numeric", month: "long", year: "numeric",
  });

  return (
    <>
      <View style={[ui.card, surface.card, ui.rightAligned, { backgroundColor: colors.sageTint }]}>
        <Copy bold style={{ color: colors.green }}>وجد {listing.name} بيتًا جديدًا</Copy>
        {!!accepted && <Copy bold={false} style={theme.muted}>اسم المتبنّي · {accepted.applicantName}</Copy>}
        {!!date && <Copy bold={false} style={theme.muted}>تاريخ التبني · {date}</Copy>}
      </View>
      {state.received.loading && <ActivityIndicator color={colors.green} />}
      {state.received.error && <Copy style={theme.error}>تعذر تحميل طلبات التبني.</Copy>}
      {others.length > 0 && (
        <View style={theme.stack}>
          <Copy bold style={theme.heading}>طلبات التبني الأخرى</Copy>
          {others.map(request => (
            <View key={request.id} style={[ui.card, surface.card]}>
              <View style={theme.row}>
                <Copy bold style={theme.fill}>{request.applicantName}</Copy>
                <Copy style={ui.badge}>{requestLabels[request.status]}</Copy>
              </View>
              <Copy style={theme.muted}>{request.message}</Copy>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

export default function AdoptionDetailsScreen({ navigation, route }) {
  const { id } = route.params;
  const user = useContext(AuthContext).state.user;
  const { state, watchListing } = useContext(AdoptionContext);
  useFocusEffect(useCallback(() => watchListing(id), [id, watchListing]));
  const details = state.details;
  if (details?.id !== id || details.loading) {
    return <Page navigation={navigation} title="تفاصيل الحيوان"><ActivityIndicator /></Page>;
  }
  const listing = details.listing;
  if (!listing || !user || (listing.ownerId !== user.uid && listing.status !== "available")) {
    return (
      <Page navigation={navigation} title="تفاصيل الحيوان">
        <Copy>الإعلان غير متاح أو تعذر تحميله.</Copy>
      </Page>
    );
  }
  return (
    <Page navigation={navigation} title="تفاصيل الحيوان">
      <ListingDetails listing={listing} />
      {user.uid === listing.ownerId && listing.status === "adopted" &&
        <AdoptionSummary listing={listing} id={id} />}
      {user.uid === listing.ownerId && listing.status !== "adopted" &&
        <OwnerActions key={listing.status} listing={listing} id={id} navigation={navigation} />}
      {user.uid !== listing.ownerId &&
        <ApplicantActions listing={listing} id={id} navigation={navigation} user={user} />}
    </Page>
  );
}
