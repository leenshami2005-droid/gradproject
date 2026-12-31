import { adminText } from "../../../shared/theme/AdminLayout";
import LineIcon from "../../../shared/components/LineIcon";
import AuthorName from "./AuthorName";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import ProfilePhoto from "../../veterinarian/components/ProfilePhoto";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import CommunityModal from "./CommunityModal";

function commentDate(value) {
  const date = value instanceof Date ? value : value?.toDate?.();
  if (!date) return "الآن";
  return new Intl.DateTimeFormat("ar", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

export default function CommunityCommentsModal({ visible, post, photos, currentUid, service, onClose }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const submitLock = useRef(false);
  const postId = post?.id;

  useEffect(() => {
    if (!visible || !postId) return undefined;
    return service.watchPostComments(postId, items => {
      setComments(items);
      setLoading(false);
      setError("");
    }, () => {
      setLoading(false);
      setError("تعذّر تحميل التعليقات. تحقق من الاتصال وحاول مجددًا.");
    });
  }, [postId, service, visible]);

  async function submitComment() {
    if (!post || submitLock.current) return;
    submitLock.current = true;
    setSending(true);
    setError("");
    try {
      if (editing) await service.updateCommunityComment(post.id, editing, text);
      else await service.addCommunityComment(post.id, text);
      setEditing(null);
      setText("");
    } catch (caught) {
      setError(caught?.message || "تعذّر إرسال التعليق.");
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  }

  async function confirmDelete() {
    if (!post || !deleteId || submitLock.current) return;
    submitLock.current = true;
    setSending(true);
    setError("");
    try {
      await service.deleteCommunityComment(post.id, deleteId);
      if (editing === deleteId) { setEditing(null); setText(""); }
      setDeleteId(null);
    } catch (caught) {
      setError(caught?.message || "تعذّر حذف التعليق.");
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  }

  return (
    <CommunityModal visible={visible} onClose={onClose} title="التعليقات">
      {!post ? null : (
        <>
          {loading && <ActivityIndicator color={colors.green} accessibilityLabel="جارٍ تحميل التعليقات" />}
          {!loading && !error && comments.length === 0 && <Copy style={theme.muted}>لا توجد تعليقات بعد</Copy>}
          {comments.length > 0 && (
            <FlatList
              data={comments}
              keyExtractor={item => item.id}
              style={styles.list} keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <View style={styles.comment}>
                  <View style={styles.commentHeader}>
                    <ProfilePhoto size={32} uri={item.authorPhotoUrl || photos?.get(item.authorId)} name={item.authorName || "عضو"} />
                    <View style={theme.fill}>
                      <AuthorName item={item} />
                      <Copy style={[theme.muted, styles.date]}>{commentDate(item.createdAt)}</Copy>
                    </View>
                    {item.authorId === currentUid && (
                      <Pressable disabled={sending} accessibilityRole="button" onPress={() => {
                        setEditing(item.id);
                        setText(item.text);
                        setDeleteId(null);
                      }}><Copy style={{ color: colors.green }}>تعديل</Copy></Pressable>
                    )}
                    {item.authorId === currentUid && (
                      <Pressable disabled={sending} accessibilityRole="button"
                        onPress={() => setDeleteId(deleteId === item.id ? null : item.id)}>
                        <Copy bold style={theme.error}>{deleteId === item.id ? "إلغاء" : "حذف"}</Copy>
                      </Pressable>
                    )}
                  </View>
                  <Copy style={adminText}>{item.text}</Copy>
                  {deleteId === item.id && (
                    <View style={styles.confirmRow}>
                      <Copy style={theme.fill}>حذف هذا التعليق؟</Copy>
                      <Pressable accessibilityRole="button" onPress={confirmDelete}>
                        <Copy bold style={theme.error}>تأكيد الحذف</Copy>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          )}
          {!!error && <Copy style={theme.error}>{error}</Copy>}
          {editing && <Pressable disabled={sending} onPress={() => { setEditing(null); setText(""); }}>
            <Copy style={theme.muted}>إلغاء التعديل</Copy>
          </Pressable>}
          <View style={theme.row}>
            <TextInput accessibilityLabel={editing ? "تعديل التعليق" : "أضف تعليقاً"} value={text}
              onChangeText={setText} multiline maxLength={500} editable={!sending}
              placeholder="أضف تعليقاً..." placeholderTextColor={colors.muted}
              style={[theme.text, adminText, styles.input]} />
            <Pressable accessibilityRole="button" onPress={submitComment} disabled={sending || !text.trim()}
              accessibilityLabel={editing ? "حفظ التعليق" : "إرسال التعليق"}
              accessibilityState={{ disabled: sending || !text.trim(), busy: sending }}
              style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center",
                backgroundColor: text.trim() || sending ? colors.green : colors.line }}>
              {sending ? <ActivityIndicator color={colors.white} /> :
                <LineIcon name={editing ? "edit" : "send"} size={25} color={text.trim() ? colors.white : colors.muted} />}
            </Pressable>
          </View>
        </>
      )}
    </CommunityModal>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 360, minHeight: 0, flexShrink: 1, flexGrow: 0 },
  input: {
    flex: 1, minHeight: 46, maxHeight: 100, paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20, backgroundColor: "#FFFCF8DB", borderWidth: 1, borderColor: "#ADBFA077",
  },
  comment: { paddingVertical: 10, gap: 5 },
  commentHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  date: { fontSize: 12 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  confirmRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 5 },
});
