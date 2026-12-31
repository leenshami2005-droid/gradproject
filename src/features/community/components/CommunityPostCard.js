import {completeListing} from "../../veterinarian/utils/clinic";
import Sheet from "../../../shared/components/Sheet";
import ProfilePhoto from "../../veterinarian/components/ProfilePhoto";
import Button from "../../../shared/components/Button";
import useHelperStats from "../../sos/hooks/useHelperStats";
import {doc,onSnapshot} from "firebase/firestore";
import {db} from "../../../config/firebase";
import {imageHeight,ratingLabel} from "../utils/presentation";
import { adminText } from "../../../shared/theme/AdminLayout";
import { ltr } from "../../../shared/theme/direction";
import { useEffect, useRef, useState } from "react";
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import AuthorName from "./AuthorName";
import LineIcon from "../../../shared/components/LineIcon";
import CommunityModal from "./CommunityModal";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import { communityInitials } from "../utils/community";

function publicationDate(value) {
  const date = value instanceof Date ? value : value?.toDate?.();
  if (!date) return "جارٍ النشر";
  return new Intl.DateTimeFormat("ar", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function Interaction({ label, icon, count, active, onPress, disabled }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: String(count) }}
    disabled={disabled} onPress={onPress} style={styles.action}>
    <LineIcon name={icon} size={24} color={active ? "#d33145" : colors.ink} filled={active} />
    <Copy>{count}</Copy>
  </Pressable>;
}

export default function CommunityPostCard({
  post,
  currentUid,
  service,
  onLike,
  onComments,
  onEdit,
  onDelete,
  onReport,
  onContact,
}) {
  const [menu, setMenu] = useState(null);
  // On iOS, present the next sheet only once UIKit has dismissed this one.
  const nextAction = useRef(null);
  function finishMenu() {
    const action = nextAction.current;
    nextAction.current = null;
    setMenu(null);
    action?.(post);
  }
  const [liking, setLiking] = useState(false);
  const likeLock = useRef(false);
  const [likes, setLikes] = useState({ count: 0, liked: false });
  const [commentSummary, setCommentSummary] = useState({ count: 0, latest: null });
  const [open,setOpen]=useState(false);
  const [ratios,setRatios]=useState({});
  const [error, setError] = useState("");
  const [failedPhotoUrl, setFailedPhotoUrl] = useState("");
  const [carouselWidth, setCarouselWidth] = useState(0);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const ownPost = post.authorId === currentUid;
  const postId = post.id;
  const authorId = post.authorId;

  useEffect(() => {
    const stopLikes = service.watchPostLikes(postId, setLikes, () => {
      setError("تعذّر تحميل الإعجابات.");
    });
    const stopComments = service.watchPostCommentCount(postId, setCommentSummary, () => {
      setError("تعذّر تحميل عدد التعليقات.");
    });
    return () => {
      stopLikes();
      stopComments();

    };
  }, [authorId, currentUid, ownPost, postId, service]);

  async function toggleLike() {
    if (likeLock.current) return;
    likeLock.current = true;
    setLiking(true);
    try { await onLike(post, !likes.liked); }
    finally {
      likeLock.current = false;
      setLiking(false);
    }
  }

  const actions = ownPost
    ? [["تعديل المنشور", onEdit], ["حذف المنشور", onDelete]]
    : [["الإبلاغ عن المنشور", onReport]];

  return (
    <View style={styles.card}>
      <View style={styles.authorRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="عرض الملف الشخصي" disabled={ownPost} onPress={()=>setOpen(true)} style={styles.avatar}>
          {post.authorPhotoUrl && failedPhotoUrl !== post.authorPhotoUrl ? (
            <Image source={{ uri: post.authorPhotoUrl }} resizeMode="cover" style={styles.avatarImage}
              onError={() => setFailedPhotoUrl(post.authorPhotoUrl)} />
          ) : (
            <Copy bold style={styles.initials}>{communityInitials(post.authorName)}</Copy>
          )}
        </Pressable>
        {open && !ownPost && <AuthorSheet key={authorId} post={post} service={service} close={()=>setOpen(false)} contact={()=>{setOpen(false);onContact(authorId,post.authorRole);}} />}
        <View style={theme.fill}>
          <AuthorName item={post} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="خيارات المنشور"
          onPress={() => setMenu(true)} style={styles.action}>
          <LineIcon name="dots" color={colors.ink} size={24} />
        </Pressable>
      </View>
      {menu !== null && <CommunityModal visible={menu} onDismiss={finishMenu} title="خيارات المنشور"
        onClose={() => setMenu(null)}>
        {[...actions, ["إلغاء", null]].map(([label, handler]) =>
          <Pressable key={label} accessibilityRole="button" style={styles.menuItem}
            onPress={() => {
              nextAction.current = handler;
              setMenu(false);
              if (Platform.OS !== "ios") finishMenu();
            }}>
            <Copy style={handler === onDelete && theme.error}>{label}</Copy>
          </Pressable>)}
      </CommunityModal>}

      {!!post.text && <Copy style={styles.postText}>{post.text}</Copy>}

      {post.images?.length > 0 && (
        <View style={styles.carousel} onLayout={event => setCarouselWidth(event.nativeEvent.layout.width)}>
          {carouselWidth > 0 && (
            <ScrollView
              horizontal
              pagingEnabled
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              style={[styles.carouselTrack,{height:imageHeight(carouselWidth,ratios[post.images[carouselIndex]?.imageUrl])}]}
              onMomentumScrollEnd={event => {
                const offset = Math.abs(event.nativeEvent.contentOffset.x);
                setCarouselIndex(Math.min(post.images.length - 1, Math.round(offset / carouselWidth)));
              }}>
              {post.images.map((image, index) => (
                <View key={`${image.imageUrl}-${index}`} style={[styles.carouselPage, { width: carouselWidth }]}>
                  <Image onLoad={({nativeEvent:{source}})=>{
                    if(source?.width && source.height) setRatios(old=>({...old,[image.imageUrl]:source.width/source.height}));
                  }} source={{ uri: image.imageUrl }} resizeMode="contain" style={styles.postImage} />
                </View>
              ))}
            </ScrollView>
          )}
          {post.images.length > 1 && (
            <View style={styles.pagination} accessibilityLabel={`الصورة ${carouselIndex + 1} من ${post.images.length}`}>
              {post.images.map((image, index) => (
                <View key={`${image.imageUrl}-dot-${index}`}
                  style={[styles.dot, index === carouselIndex && styles.activeDot]} />
              ))}
            </View>
          )}
        </View>
      )}

      {commentSummary.latest && (
        <View style={styles.commentPreview}>
          <AuthorName item={commentSummary.latest} />
          <Copy style={adminText} numberOfLines={2}>{commentSummary.latest.text}</Copy>
        </View>
      )}

      <View style={styles.engagement}>
        <Interaction label={likes.liked ? "إلغاء الإعجاب" : "إعجاب"} icon="heart"
          count={likes.count} active={likes.liked} disabled={liking} onPress={toggleLike} />
        <Interaction label="التعليقات" icon="bubble" count={commentSummary.count} onPress={() => onComments(post)} />
      </View>
      <Copy style={[theme.muted, styles.date]}>{publicationDate(post.createdAt)}</Copy>
      {!!error && <Copy style={theme.error}>{error}</Copy>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...theme.card, ...theme.rtl, gap: 10 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, overflow: "hidden",
    alignItems: "center", justifyContent: "center", backgroundColor: colors.sageTint,
  },
  avatarImage: { width: "100%", height: "100%" },
  initials: { color: colors.green, fontSize: 19 },
  date: { fontSize: 13 },
  postText: { ...adminText, lineHeight: 25 },
  commentPreview: { gap: 2 },
  carousel: { width: "100%", overflow: "hidden", borderRadius: 14 },
  carouselTrack: { ...ltr },
  carouselPage: { height: "100%", alignItems: "center", justifyContent: "center", ...ltr },
  postImage: { width: "100%", height: "100%" },
  pagination: { ...ltr, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingVertical: 9 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.line },
  activeDot: { width: 18, backgroundColor: colors.green },
  menuItem: { minHeight: 44, justifyContent: "center" },
  engagement: { ...theme.row, flexWrap: "wrap" },
  action: { ...theme.row, gap: 6, minWidth: 44, minHeight: 44, justifyContent: "center" },
});

function AuthorSheet({post,service,close,contact}){
  const id=post.authorId;
  const [visible,setVisible]=useState(false);
  const [clinic,setClinic]=useState(null);
  useEffect(()=>service.watchPostAuthorContact(id,setVisible,()=>setVisible(false)),[id,service]);
  useEffect(()=>onSnapshot(doc(db,"publicClinics",id),{includeMetadataChanges:true},
    snap=>setClinic(snap.metadata.fromCache || !completeListing(snap.data())?null:snap.data().clinicName),()=>setClinic(null)),[id]);
  const role=clinic?"veterinarian":post.authorRole;
  const stats=useHelperStats(role==="veterinarian"?null:id);
  const rating=ratingLabel(role,stats);
  return <Sheet close={close}>
    <View style={theme.row}>
      <ProfilePhoto name={post.authorName || "عضو في رفق"} uri={post.authorPhotoUrl} size={60}/>
      <View style={theme.fill}>
        <AuthorName item={{...post,authorVerified:!!clinic || post.authorVerified}}/>
        <Copy style={theme.muted}>{{personal:"حساب شخصي",rescuer:"منقذ حيوانات",veterinarian:"طبيب بيطري"}[role] || "عضو في رفق"}</Copy>
      </View>
    </View>
    {!!clinic && <Copy bold>{clinic}</Copy>}
    {!!rating && <Copy>{rating}</Copy>}
    {visible && (role!=="veterinarian" || !!clinic) && <Button label="تواصل عبر واتساب" onPress={contact}/>}
  </Sheet>;
}
