import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { Image, Platform } from "react-native";
import { fetch } from "expo/fetch";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_DIMENSION = 1280;
const UPLOAD_ENDPOINT = `https://api.cloudinary.com/v1_1/${process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`;
const CLOUDINARY_URL_PREFIX = "https://res.cloudinary.com/cavu5idb/image/upload/";
const inFlightUploads = new Map();
const completedUploads = new Map();

export class ImageUploadError extends Error {
  constructor(message) {
    super(message);
    this.name = "ImageUploadError";
  }
}

function assertCloudinaryConfig() {
  if (!process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || !process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET) {
    throw new ImageUploadError("إعدادات رفع الصور غير مكتملة. يرجى التواصل مع الدعم.");
  }
}

function pickerMessage(error) {
  if (error?.code === "ERR_CANCELED") return null;
  return "تعذّر فتح الصور. تحقق من الأذونات وحاول مرة أخرى.";
}

async function requestPermission(getPermission, requestPermission, label) {
  const current = await getPermission();
  const permission = current.granted ? current : await requestPermission();
  if (!permission.granted) {
    throw new ImageUploadError(`يرجى السماح بالوصول إلى ${label} من إعدادات الجهاز.`);
  }
}

async function pickImage(source) {
  try {
    if (source === "camera") {
      await requestPermission(
        ImagePicker.getCameraPermissionsAsync,
        ImagePicker.requestCameraPermissionsAsync,
        "الكاميرا"
      );
    } else {
      await requestPermission(
        ImagePicker.getMediaLibraryPermissionsAsync,
        ImagePicker.requestMediaLibraryPermissionsAsync,
        "معرض الصور"
      );
    }

    const result = source === "camera"
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    if (result.canceled) return null;
    const uri = result.assets?.[0]?.uri;
    if (!uri) throw new ImageUploadError("لم يتم اختيار صورة صالحة.");
    return uri;
  } catch (error) {
    if (error instanceof ImageUploadError) throw error;
    if (error?.code === "ERR_CANCELED") return null;
    throw new ImageUploadError(pickerMessage(error));
  }
}

export const selectImageFromGallery = () => pickImage("gallery");
export const captureImageWithCamera = () => pickImage("camera");

export function isLocalImageUri(uri) {
  return typeof uri === "string" && /^(?:(?:file|content|ph|assets-library|blob):|data:image\/[^;]+;base64,)/i.test(uri);
}

async function checkedFile(uri) {
  const file = Platform.OS === "web" ? await (await fetch(uri)).blob() : new File(uri);
  if (!Number.isSafeInteger(file.size) || file.size <= 0) {
    throw new ImageUploadError("تعذّر التحقق من حجم الصورة. اختر صورة أخرى.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new ImageUploadError("حجم الصورة يتجاوز 5 ميغابايت. اختر صورة أصغر.");
  }
  return file;
}

// Conversion normally strips camera metadata. Avoid publishing an original
// containing EXIF or XMP, which may include the photographer’s location.
function hasCameraMetadata(bytes) {
  const signatures = ["Exif", "EXIF", "eXIf", "XMP ", "xmpmeta", "http://ns.adobe.com/xap/"];
  return signatures.some(tag => {
    let at = bytes.indexOf(tag.charCodeAt(0));
    while (at !== -1) {
      if (String.fromCharCode(...bytes.subarray(at, at + tag.length)) === tag) return true;
      at = bytes.indexOf(tag.charCodeAt(0), at + 1);
    }
    return false;
  });
}

async function compressImage(uri) {
  let context, image;
  try {
    context = ImageManipulator.ImageManipulator.manipulate(uri, {
      maxWidth: MAX_DIMENSION,
      maxHeight: MAX_DIMENSION,
    });
    image = await context.renderAsync();
    const result = await image.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: 0.8 });
    return { file: await checkedFile(result.uri), name: "upload.jpg" };
  } catch {
    try {
      const file = await checkedFile(uri);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const matches = (...values) => values.every((v, i) => bytes[i] === v);
      const ext = matches(255, 216, 255) ? "jpg"
        : matches(137, 80, 78, 71, 13, 10, 26, 10) ? "png"
        : matches(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP" ? "webp" : null;
      const { width, height } = await Image.getSize(uri);
      if (ext && !hasCameraMetadata(bytes) && file.type === (ext === "jpg" ? "image/jpeg" : "image/" + ext)
        && width > 0 && height > 0 && Math.max(width, height) <= MAX_DIMENSION) {
        return { file, name: "upload." + ext };
      }
    } catch (error) {
      if (error instanceof ImageUploadError) throw error;
    }
    throw new ImageUploadError("تعذّر تجهيز الصورة. حاول مجددًا أو اختر صورة أصغر بصيغة JPEG أو PNG أو WebP.");
  } finally {
    image?.release();
    context?.release();
  }
}

function validateUploadResponse(payload) {
  const { secure_url: secureUrl, public_id: publicId } = payload ?? {};
  // Never cache a response that Firestore will reject on every retry.
  if (typeof secureUrl !== "string" || secureUrl.length > 2048 || !secureUrl.startsWith(CLOUDINARY_URL_PREFIX)
    || !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(?:jpe?g|png|webp)$/.test(secureUrl.slice(CLOUDINARY_URL_PREFIX.length))
    || typeof publicId !== "string" || publicId.length > 255 || !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(publicId)) {
    throw new ImageUploadError("أعاد خادم الصور بيانات غير صالحة. حاول مرة أخرى.");
  }
  return { imageUrl: secureUrl, imagePublicId: publicId };
}

async function performUpload(uri) {
  assertCloudinaryConfig();
  const { file, name } = await compressImage(uri);
  const body = new FormData();
  body.append("file", file, name);
  body.append("upload_preset", process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET);

  let response;
  try {
    response = await fetch(UPLOAD_ENDPOINT, { method: "POST", body });
  } catch {
    throw new ImageUploadError("تعذّر الاتصال بخدمة الصور. تحقق من الإنترنت وحاول مجددًا.");
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ImageUploadError("تعذّر قراءة استجابة خدمة الصور. حاول مرة أخرى.");
  }
  if (!response.ok) {
    throw new ImageUploadError("فشل رفع الصورة. حاول مرة أخرى.");
  }
  return validateUploadResponse(payload);
}

export function uploadImage(uri) {
  if (!isLocalImageUri(uri)) {
    return Promise.reject(new ImageUploadError("الصورة المحددة غير صالحة للرفع."));
  }
  if (completedUploads.has(uri)) return Promise.resolve(completedUploads.get(uri));
  if (inFlightUploads.has(uri)) return inFlightUploads.get(uri);

  const upload = performUpload(uri).then(result => {
    completedUploads.set(uri, result);
    return result;
  }).finally(() => inFlightUploads.delete(uri));
  inFlightUploads.set(uri, upload);
  return upload;
}

export async function resolveImageForSave(uri, existingPublicId = null) {
  if (!uri) return { imageUrl: null, imagePublicId: null };
  if (isLocalImageUri(uri)) return uploadImage(uri);
  if (typeof uri === "string" && uri.startsWith(CLOUDINARY_URL_PREFIX)) {
    return { imageUrl: uri, imagePublicId: existingPublicId || null };
  }
  throw new ImageUploadError("رابط الصورة غير صالح.");
}
