import { collection, limit, onSnapshot, orderBy, query, startAfter, where } from "firebase/firestore";

// Keep loaded pages live. When a new post shifts a boundary, only listeners
// downstream of that cursor need replacing. createdAt is immutable in rules.
export function watchFeed(db, onPosts, onError, pageSize = 12, authorId = null) {
  const pages = [];
  let requested = 1;
  let active = true;

  function trim(index) {
    for (const page of pages.splice(index)) page.stop();
  }

  function listen(index, cursor) {
    const page = {};
    pages[index] = page;
    const ref = query(collection(db, "communityPosts"),
      ...(authorId ? [where("authorId", "==", authorId)] : []),
      orderBy("createdAt", "desc"),
      ...(cursor ? [startAfter(cursor)] : []), limit(pageSize + 1));
    const timeout = setTimeout(() => fail(new Error("Community feed timeout")), 15000);
    const unsubscribe = onSnapshot(ref, { includeMetadataChanges: true }, snapshot => {
      if (!active || pages[index] !== page || snapshot.metadata.hasPendingWrites) return;
      // A partial cache may omit the cursor or include only a later page.
      if (snapshot.metadata.fromCache) return;
      clearTimeout(timeout);
      const docs = snapshot.docs.slice(0, pageSize);
      const last = docs[docs.length - 1];
      const changed = page.last?.id !== last?.id;
      page.last = last;
      page.more = snapshot.size > pageSize;
      page.items = docs.map(row => ({ ...row.data(), id: row.id }));
      if (changed || !page.more) trim(index + 1);
      if (page.more && index + 1 < requested && !pages[index + 1]) {
        listen(index + 1, last);
        return;
      }
      if (pages.every(p => p.items)) {
        requested = pages.length;
        onPosts(pages.flatMap(p => p.items), pages[pages.length - 1].more);
      }
    }, fail);
    page.stop = () => { clearTimeout(timeout); unsubscribe(); };

    function fail(error) {
      if (active && pages[index] === page) {
        active = false;
        trim(0);
        onError(error);
      }
    }
  }

  listen(0);
  return {
    more() {
      const last = pages[pages.length - 1];
      if (!active || !last?.more) return;
      requested = pages.length + 1;
      listen(pages.length, last.last);
    },
    stop() { active = false; trim(0); },
  };
}
