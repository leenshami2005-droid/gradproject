import { useRef } from "react";

// Form locks serialize writes. Keep navigation one-shot even during the pop animation.
export function returnAfterSave(navigation, returned, saved = true) {
  if (!saved || returned.current || !navigation.isFocused()) return false;
  returned.current = true;
  navigation.goBack();
  return true;
}

export default function useReturnAfterSave(navigation) {
  const returned = useRef(false);
  return (saved = true) => returnAfterSave(navigation, returned, saved);
}
