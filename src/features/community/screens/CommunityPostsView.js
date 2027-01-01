import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import LineIcon from "../../../shared/components/LineIcon";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import CommunityCommentsModal from "../components/CommunityCommentsModal";
import CommunityComposerModal from "../components/CommunityComposerModal";
import CommunityContactSettingsModal from "../components/CommunityContactSettingsModal";
import CommunityModal from "../components/CommunityModal";
import CommunityPostCard from "../components/CommunityPostCard";
import CommunityReportModal from "../components/CommunityReportModal";

export default function CommunityPostsView({
  currentUid, hasPaw,
  service,
  selectImageFromGallery,
  captureImageWithCamera,
  showCamera = true,
}) {
  const [mine, setMine] = useState(false);
  const feed = useRef(null);
  const [more, setMore] = useState(false);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [actionError, setActionError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [composerVisible, setComposerVisible] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [commentsPost, setCommentsPost] = useState(null);
  const [reportPost, setReportPost] = useState(null);
  const [deletingPost, setDeletingPost] = useState(null);
  const deleteLock = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const visiblePosts = currentUid ? posts : [];
  const visibleLoading = currentUid ? loading : false;
  const visibleFeedError = currentUid ? feedError : "يرجى تسجيل الدخول لعرض المنشورات.";

  useEffect(() => {
    if (!currentUid) return undefined;
    feed.current = service.watchCommunityPosts((items, hasMore) => {
      setMore(hasMore);
      setPosts(items);
      setLoading(false);
      setFeedError("");
    }, () => {
      setLoading(false);
      setFeedError("تعذّر تحميل المنشورات. تحقق من الاتصال وحاول مجددًا.");
    }, mine ? currentUid : null);
    return () => feed.current.stop();
  }, [attempt, currentUid, service, mine]);

  const notifyActionError = useCallback(message => setActionError(message), []);

  function openComposer() {
    setEditingPost(null);
    setComposerVisible(true);
  }

  function openEditor(post) {
    setEditingPost(post);
    setComposerVisible(true);
  }

  function retryFeed() {
    setLoading(true);
    setFeedError("");
    setAttempt(value => value + 1);
  }

  async function savePost(text, images) {
    if (editingPost) {
      await service.updateCommunityPost(editingPost.id, text, images);
    } else {
      await service.createCommunityPost(text, images);
    }
  }

  async function contactAuthor(uid,role) {
    setActionError("");
    try {
      const url = await service.getPostAuthorContact(uid,role);
      await Linking.openURL(url);
    } catch (error) {
      notifyActionError(error?.message || "تعذّر فتح واتساب.");
    }
  }

  async function confirmDelete() {
    if (!deletingPost || deleteLock.current) return;
    deleteLock.current = true;
    setDeleting(true);
    setActionError("");
    try {
      await service.deleteCommunityPost(deletingPost.id);
      setDeletingPost(null);
    } catch (error) {
      setActionError(error?.message || "تعذّر حذف المنشور.");
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headingRow}>
        <View style={theme.fill}>
          {!mine && <Copy bold style={theme.title}>المنشورات</Copy>}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="إعدادات التواصل عبر المنشورات"
          onPress={() => setSettingsVisible(true)} style={styles.settingsButton}>
          <Copy bold style={styles.settingsText}>التواصل</Copy>
        </Pressable>
      </View>
      <View style={theme.row}>
        {["الكل", "منشوراتي"].map((label, index) => {
          const selected = mine === Boolean(index);
          return <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }}
            style={[styles.filter, selected && styles.selected]} onPress={() => {
              if (selected) return;
              setPosts([]);
              setLoading(true);
              setMore(false);
              setFeedError("");
              setMine(Boolean(index));
            }}>
            <Copy bold={selected} style={selected && styles.selectedText}>{label}</Copy>
          </Pressable>;
        })}
      </View>
      {!!actionError && (
        <View style={styles.errorBanner}>
          <Copy style={[theme.error, theme.fill]}>{actionError}</Copy>
          <Pressable accessibilityRole="button" onPress={() => setActionError("")}>
            <Copy bold style={theme.error}>إغلاق</Copy>
          </Pressable>
        </View>
      )}
      {!!visibleFeedError && (
        <View style={styles.errorBanner}>
          <Copy style={[theme.error, theme.fill]}>{visibleFeedError}</Copy>
          <Pressable accessibilityRole="button" onPress={retryFeed}>
            <Copy bold style={theme.error}>إعادة المحاولة</Copy>
          </Pressable>
        </View>
      )}
    </View>
  );

  const renderEmpty = () => {
    if (visibleLoading) return <ActivityIndicator color={colors.green} accessibilityLabel="جارٍ تحميل المنشورات" />;
    if (visibleFeedError) return null;
    return <Copy style={theme.muted}>{mine ? "لم تنشر أي منشور بعد" : "لا توجد منشورات بعد"}</Copy>;
  };

  return (
    <View style={theme.page}>
      <FlatList
        data={visiblePosts}
        keyExtractor={post => post.id}
        renderItem={({ item }) => (
          <CommunityPostCard
            post={item}
            currentUid={currentUid}
            service={service}
            onLike={(post, liked) => service.setCommunityLike(post.id, liked).catch(error => notifyActionError(error.message))}
            onComments={setCommentsPost}
            onEdit={openEditor}
            onDelete={setDeletingPost}
            onReport={setReportPost}
            onContact={contactAuthor}
          />
        )}
        ListHeaderComponent={renderHeader()}
        ListFooterComponent={more && !feedError ? <Button disabled={loading}
          label={loading ? "جارٍ التحميل…" : "عرض المزيد"} style={{ marginTop: 14 }}
          onPress={() => { setLoading(true); feed.current.more(); }} /> : null}
        ListEmptyComponent={renderEmpty}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
      />

      {currentUid && <Pressable accessibilityRole="button" accessibilityLabel="إنشاء منشور"
        onPress={openComposer} style={[styles.fab, hasPaw ? Platform.select({web:{left:18},default:{end:18}}) : {start:18}]}>
        <LineIcon name="plus" color={colors.white} size={28} />
      </Pressable>}
      {composerVisible && (
        <CommunityComposerModal
          key={editingPost?.id ?? "new"}
          visible
          post={editingPost}
          onClose={() => setComposerVisible(false)}
          onSave={savePost}
          selectImageFromGallery={selectImageFromGallery}
          captureImageWithCamera={captureImageWithCamera}
          showCamera={showCamera}
        />
      )}
      {commentsPost && (
        <CommunityCommentsModal
          key={commentsPost.id}
          visible
          post={commentsPost}
          photos={new Map(posts.slice().reverse().map(item => [item.authorId, item.authorPhotoUrl]))}
          currentUid={currentUid}
          service={service}
          onClose={() => setCommentsPost(null)}
        />
      )}
      {reportPost && (
        <CommunityReportModal
          key={reportPost.id}
          visible
          post={reportPost}
          service={service}
          onClose={() => setReportPost(null)}
        />
      )}
      {settingsVisible && (
        <CommunityContactSettingsModal
          visible
          uid={currentUid}
          service={service}
          onClose={() => setSettingsVisible(false)}
        />
      )}
      <CommunityModal
        visible={Boolean(deletingPost)}
        onClose={() => !deleting && setDeletingPost(null)}
        title="حذف المنشور">
        <Copy>هل أنت متأكد من حذف هذا المنشور؟ لا يمكن التراجع عن الحذف.</Copy>
        {!!actionError && <Copy style={theme.error}>{actionError}</Copy>}
        <View style={styles.confirmActions}>
          <Button label={deleting ? "جارٍ الحذف..." : "حذف المنشور"}
            tone="red" onPress={confirmDelete} disabled={deleting} />
          <Button label="إلغاء" tone="gold"
            onPress={() => setDeletingPost(null)} disabled={deleting} />
        </View>
      </CommunityModal>
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    ...theme.rtl,
    width: "100%", maxWidth: 620, alignSelf: "center", paddingHorizontal: 16,
    paddingTop: 12, paddingBottom: 96,
  },
  header: { gap: 8, marginBottom: 12 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  settingsButton: {
    minHeight: 44, paddingHorizontal: 14, borderRadius: 13,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.sageTint,
  },
  settingsText: { color: colors.green },
  filter: { minHeight: 44, paddingHorizontal: 17, justifyContent: "center", borderRadius: 20 },
  selected: { backgroundColor: "#49634F" },
  selectedText: { color: colors.white },
  fab: {
    position: "absolute", bottom: 16, width: 56, height: 56, borderRadius: 28,
    alignItems: "center", justifyContent: "center", backgroundColor: "#49634F",
    boxShadow: "0px 3px 8px rgba(0,0,0,0.16)",
  },
  errorBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 11, borderRadius: 12, backgroundColor: "#f8e9e5",
  },
  separator: { height: 12 },
  confirmActions: { flexDirection: "row", gap: 10 },
});
