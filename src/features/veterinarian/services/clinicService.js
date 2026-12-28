import { GeoPoint } from "firebase/firestore";
import { syncClinic } from "../../appointments/services/directory";
import { auth, db } from "../../../config/firebase";
import { resolveImageForSave } from "../../../shared/services/cloudinaryImageService";

export async function saveClinic(uid, data) {
  if (auth.currentUser?.uid !== uid) throw new Error("Session changed");
  const image = await resolveImageForSave(data.imageUrl, data.imagePublicId);
  const location = new GeoPoint(data.location.latitude, data.location.longitude);
  await syncClinic(db, uid, { clinic: { ...data, ...image, location } });
}
