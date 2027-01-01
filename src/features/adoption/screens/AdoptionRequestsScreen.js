import { AdoptionVote } from "../../impact/Confirmations";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useEffect, useContext, useState } from "react";
import { FlatList, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import { styles as theme } from "../../../shared/theme/rifqTheme";
import { AdoptionContext } from "../context/AdoptionContext";
import { ListingDetails, OwnerActions } from "../components/ListingDetails";
import { requestLabels } from "../utils/adoption";
import { Choices, Contact, errorText, FeedNotice, Page, ui } from "../components/AdoptionUI";

const sent = "طلباتي";
const received = "الطلبات الواردة";

export default function AdoptionRequestsScreen({ route, navigation }) {
  const surface = useServiceTheme();
  const listingId = route.params?.listingId;
  const { state, watchFeed, decideRequest, changeListing } = useContext(AdoptionContext);
  const [tab, setTab] = useState(sent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const incoming = !!listingId || tab === received;
  const feedName = incoming ? "received" : "sent";
  const feed = state[feedName];
  const focused = useIsFocused();
  useEffect(() => {
    if (focused) return watchFeed(feedName);
  }, [focused, feedName, watchFeed, retry]);

  let items = feed.items;
  if (listingId) items = items.filter(item => item.listingId === listingId);

  const showListings = incoming && items.some(item => item.status === "accepted");
  useEffect(() => {
    if (focused && showListings) return watchFeed("mine");
  }, [focused, showListings, watchFeed, retry]);

  async function decide(item, decision) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      if (decision === "accepted") {
        await changeListing(item.listingId, "reserved", item.id);
      } else {
        await decideRequest(item.id, decision);
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function renderRequest({ item }) {
    const accepted = incoming && item.status === "accepted";
    const listing = accepted && state.mine.items.find(entry => entry.id === item.listingId);
    return (
      <View style={[ui.card, surface.card]}>
        <Copy style={ui.badge}>{requestLabels[item.status]}</Copy>
        {listing ? <ListingDetails listing={listing} /> : <Copy bold style={theme.heading}>{item.animalName}</Copy>}
        <Copy bold>{item.applicantName}</Copy>
        <Copy>{item.message}</Copy>
        {incoming && <Contact number={item.whatsappNumber} />}
        {incoming && item.status === "pending" && <>
          <Copy style={theme.muted}>القبول يحجز الحيوان ويرفض بقية الطلبات المعلّقة.</Copy>
          <View style={theme.row}>
            <Button label="قبول الطلب" style={theme.fill} disabled={busy} onPress={() => decide(item, "accepted")} />
            <Button label="رفض الطلب" tone="gold" style={[theme.fill, ui.gold]} disabled={busy} onPress={() => decide(item, "rejected")} />
          </View>
        </>}
        {accepted && !listing &&
          <FeedNotice feed={state.mine} retry={() => setRetry(retry + 1)} empty="تفاصيل الإعلان غير متاحة." />}
        {(item.status === "accepted" || (item.status === "cancelled" && item.votedAt)) && <AdoptionVote item={item}>
          {listing && listing.status === "reserved" && listing.acceptedRequestId === item.id &&
            <OwnerActions inline navigation={navigation} listing={listing} id={listing.id} />}
        </AdoptionVote>}
        {!incoming && item.status === "pending" &&
          <Button label="إلغاء الطلب" tone="gold" style={ui.gold} disabled={busy} onPress={() => decide(item, "cancelled")} />}
      </View>
    );
  }

  return (
    <Page title={listingId ? received : "طلبات التبني"} subtitle={route.params?.name} navigation={navigation} list>
      {(!listingId || error) && (
        <View style={ui.content}>
          {!listingId && <Choices options={[sent, received]} selected={tab} onSelect={setTab} />}
          {!!error && <Copy style={theme.error}>{error}</Copy>}
        </View>
      )}
      <FlatList contentContainerStyle={ui.content} data={items} keyExtractor={item => item.id}
        renderItem={renderRequest} ListEmptyComponent={
          <FeedNotice feed={feed} retry={() => setRetry(retry + 1)} empty="لا توجد طلبات حاليًا." />
        } />
    </Page>
  );
}
