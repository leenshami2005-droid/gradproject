import { useIsFocused } from "@react-navigation/native";
import { SignedInTheme, ServiceSurface } from "../../../shared/theme/ServiceTheme";
import { styles } from "../../../shared/theme/rifqTheme";
import { useContext } from "react";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import * as communityService from "../services/communityService";
import {
  captureImageWithCamera,
  selectImageFromGallery,
} from "../../../shared/services/cloudinaryImageService";
import CommunityPostsView from "./CommunityPostsView";

export default function CommunityPostsScreen({route}) {
  const { state } = useContext(AuthContext);
  const focused = useIsFocused();
  if (!focused) return null;
  return (
    <SignedInTheme><ServiceSurface style={styles.page} edges={["top", "left", "right"]}>
      <CommunityPostsView key={state.user?.uid}
        hasPaw={route?.name === "communityposts"} currentUid={state.user?.uid}
        service={communityService}
        selectImageFromGallery={selectImageFromGallery}
        captureImageWithCamera={captureImageWithCamera}
      />
    </ServiceSurface></SignedInTheme>
  );
}
