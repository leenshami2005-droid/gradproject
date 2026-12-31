import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { rtl } from "../../../shared/theme/direction";
import React, { useRef, useState } from "react";
import {
  Animated, Keyboard, Modal, PanResponder, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { normalizeWhatsAppNumber } from "../utils/whatsappNumber";
import { caseTypeLabels } from "../constants/reportTypes";
import LocationPickerScreen from "../screens/LocationPickerScreen";
import ImagePickerField from "../../../shared/components/ImagePickerField";
import { resolveImageForSave } from "../../../shared/services/cloudinaryImageService.js";

const caseTypes = Object.keys(caseTypeLabels);
const dismissDistance = 100;

export default function SOSForm({ onSubmit, submitDisabled = false}) {
  const surface = useServiceTheme();
  const [caseType, setCaseType] = useState(null);
  const [whatsappInput, setWhatsappInput] = useState("");
  const [description, setDescription] = useState("");
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
const [selectedAddress, setSelectedAddress] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageError, setImageError] = useState("");
  const [sheetTranslateY] = useState(() => new Animated.Value(0));
  // Block a second tap immediately, before the disabled button renders.
  const submissionInFlight = useRef(false);

  function closeLocationPicker() {
    setModalVisible(false);
  }

  function handleConfirmLocation(location, address) {

    setSelectedLocation(location);
    setSelectedAddress(address);
    closeLocationPicker();
  }

  const [dragHandleResponder] = useState(() => {
    let dragStartOffset = 0;

    function restoreSheet() {
      Animated.spring(sheetTranslateY, {
        toValue: 0,
        overshootClamping: true,
        useNativeDriver: false,
      }).start();
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        sheetTranslateY.stopAnimation((offset) => {
          dragStartOffset = offset;
        });
      },
      onPanResponderMove: (_, { dy }) => {
        sheetTranslateY.setValue(Math.max(0, dragStartOffset + dy));
      },
      onPanResponderRelease: (_, { dy }) => {
        if (dy > dismissDistance) {
          closeLocationPicker();
          return;
        }
        restoreSheet();
      },
      onPanResponderTerminate: restoreSheet,
    });
  });

  const whatsappNumber = normalizeWhatsAppNumber(whatsappInput);
  const trimmedDescription = description.trim();
  const caseTypeLabel = caseType ? caseTypeLabels[caseType] : "اختر نوع الحالة";
  const isSubmitDisabled = isSubmitting || submitDisabled;
 const address = [
  selectedAddress?.city,
  selectedAddress?.street
].filter(Boolean).join(" - ");
 const locationTitle = selectedLocation
  ? "تم تحديد الموقع"
  : "تحديد موقع الحيوان";

const locationSubtitle = selectedLocation
  ? "اضغط لتغيير الموقع"
  : "اختر الموقع على الخريطة";

const pinColor = selectedLocation
  ? "#47664b"
  : "#877b72";

  function openLocationPicker() {
    Keyboard.dismiss();
    sheetTranslateY.setValue(0);
    setModalVisible(true);
  }


  // Handle form submission
  async function handleSubmit() {
    if (submitDisabled || submissionInFlight.current) return;
    setAttemptedSubmit(true);
    if (!caseType || !trimmedDescription || !selectedLocation || !whatsappNumber) return;

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSelectorOpen(false);
    Keyboard.dismiss();

    try {
      let image;
      try {
        image = await resolveImageForSave(selectedImage);
      } catch (error) {
        const message = error?.message;
        setImageError(typeof message === "string" && /[\u0600-\u06FF]/.test(message)
          ? message : "تعذّر رفع الصورة. تحقق من اتصالك وحاول مرة أخرى.");
        return;
      }

      const submitted = await onSubmit({
        caseType,
        description: trimmedDescription,
        location: selectedLocation,
        address: selectedAddress && {
          city: selectedAddress.city ?? null,
          street: selectedAddress.street ?? null,
          name: selectedAddress.name ?? null,
        },
        whatsappNumber,
        ...image,
      });
      if (submitted !== true) return;

      setCaseType(null);
      setDescription("");
      setWhatsappInput("");
      setSelectedLocation(null);
      setSelectedAddress(null);
      setSelectedImage(null);
      setImageError("");
      setAttemptedSubmit(false);
    } finally {
      submissionInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <View style={[styles.formCard, surface.card]}>
      <ImagePickerField
        value={selectedImage}
        onChange={uri => {
          setSelectedImage(uri);
          setImageError("");
        }}
        disabled={isSubmitDisabled}
        previewStyle={[styles.photoButton,surface.primary]}
      >
        <Text style={styles.photoButtonText}>إضافة صورة　▧</Text>
      </ImagePickerField>
      {!!imageError && <Text style={styles.error}>{imageError}</Text>}

      <Text style={styles.fieldLabel}>نوع الحالة</Text>
      <TouchableOpacity
        disabled={isSubmitting}
        onPress={() => setSelectorOpen(!selectorOpen)}
        style={[styles.field, surface.field, styles.selector]}
      >
        <Text style={styles.fieldText}>{caseTypeLabel}</Text>
        <Text style={styles.selectorArrow}>{selectorOpen ? "▴" : "▾"}</Text>
      </TouchableOpacity>

      {selectorOpen && caseTypes.map((value) => (
        <TouchableOpacity
          key={value}
          onPress={() => {
            setCaseType(value);
            setSelectorOpen(false);
          }}
          style={[styles.field, surface.field, caseType === value && styles.selectedOption]}
        >
          <Text style={styles.fieldText}>{caseTypeLabels[value]}</Text>
        </TouchableOpacity>
      ))}
      {attemptedSubmit && !caseType && (
        <Text style={styles.error}>اختر نوع الحالة.</Text>
      )}

      <Text style={styles.fieldLabel}>موقع الحالة</Text>
      <TouchableOpacity
        onPress={openLocationPicker}
        style={[styles.field, surface.field, styles.locationField]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path
            d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"
            fill="none"
            stroke={pinColor}
            strokeWidth={2}
          />
          <Circle cx={12} cy={10} r={2.5} fill={pinColor} />
        </Svg>
        <View style={styles.locationDetails}>
          <Text style={[styles.fieldText, styles.locationTitle]}>{locationTitle}</Text>
          {!!address && <Text style={styles.fieldText}>{address}</Text>}
          <Text style={[styles.fieldText, styles.locationSubtitle]}>{locationSubtitle}</Text>
        </View>
      </TouchableOpacity>
      {attemptedSubmit && !selectedLocation && (
        <Text style={styles.error}>حدد موقع الحيوان.</Text>
      )}

      <Text style={styles.fieldLabel}>رقم الواتساب للتواصل</Text>
      <TextInput
        accessibilityLabel="رقم الواتساب للتواصل"
        keyboardType="phone-pad"
        autoComplete="tel"
        editable={!isSubmitting}
        value={whatsappInput}
        onChangeText={setWhatsappInput}
        placeholder="07XXXXXXXX  /  +9627XXXXXXXX"
        placeholderTextColor="#716963"
        style={[styles.field, surface.field, styles.fieldText, styles.phone]}
      />
      {attemptedSubmit && !whatsappNumber && (
        <Text style={styles.error}>
          {whatsappInput.trim()
            ? "أدخل رقم جوّال أردنيًا صحيحًا أو رقمًا دوليًا يبدأ بـ + أو 00."
            : "أدخل رقم الواتساب للتواصل."}
        </Text>
      )}
      <Text style={[styles.fieldText, styles.notice]}>
        سيكون رقمك متاحًا للمستخدمين المسجّلين دخولهم للتواصل معك بشأن الإنقاذ.
      </Text>

      <Text style={styles.fieldLabel}>وصف مختصر للحالة</Text>
      <TextInput
        editable={!isSubmitting}
        multiline
        onChangeText={setDescription}
        placeholder="اكتب تفاصيل الحالة..."
        placeholderTextColor="#716963"
        style={[styles.field, surface.field, styles.fieldText, styles.description]}
        maxLength={1000}
        value={description}
      />
      {attemptedSubmit && !trimmedDescription && (
        <Text style={styles.error}>اكتب وصفاً للحالة.</Text>
      )}

      <TouchableOpacity
        disabled={isSubmitDisabled}
        onPress={handleSubmit}
        style={[styles.submitButton, surface.urgent]}
      >
        <Text style={styles.submitText}>
          {isSubmitting ? "جارٍ إرسال البلاغ..." : "إرسال البلاغ الآن　🐾"}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeLocationPicker}
      >
        <View style={styles.locationModal}>
          <TouchableOpacity
            activeOpacity={1}
            onPress={closeLocationPicker}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            style={[styles.locationSheet, { transform: [{ translateY: sheetTranslateY }] }]}
          >
            {modalVisible && (
              <LocationPickerScreen
                onClose={closeLocationPicker}
                handlePanHandlers={dragHandleResponder.panHandlers}
                onConfirm={handleConfirmLocation}


              />
            )}
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    backgroundColor: "#f7eddc",
    borderRadius: 24,
    padding: 16,
  },
  photoButton: {
    overflow: "hidden",
    backgroundColor: "#e88e79",
    borderRadius: 18,
    paddingVertical: 15,
    marginBottom: 16,
  },
  photoButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "right",
    writingDirection: "rtl",
  },
  fieldLabel: {
    color: "#211b16",
    fontSize: 17,
    fontWeight: "800",
    writingDirection: "rtl",
    textAlign: "right",
    marginBottom: 7,
    marginTop: 6,
  },
  field: {
    backgroundColor: "#fff",
    borderColor: "#8d8780",
    borderWidth: 1,
    borderRadius: 15,
    minHeight: 54,
    justifyContent: "center",
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  locationModal: {
    flex: 1,
    backgroundColor: "rgba(33, 27, 22, 0.52)",
    justifyContent: "flex-end",
  },
  locationSheet: {
    height: "88%",
    backgroundColor: "#f5f0e7",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },
  locationField: {
    ...rtl,
    flexDirection: "row",
    alignItems: "center",
    minHeight: 72,
    paddingVertical: 12,
    gap: 8,
  },
  locationDetails: {
    flex: 1,
    gap: 2,
  },
  locationTitle: {
    color: "#211b16",
    fontWeight: "700",
  },
  locationSubtitle: {
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 12,
  },
  fieldText: {
    color: "#716963",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  selectorArrow: {
    color: "#877b72",
    fontSize: 21,
    marginLeft: 8,
  },
  submitButton: {
    backgroundColor: "#cf654c",
    borderRadius: 17,
    paddingVertical: 15,
    marginTop: 4,
  },
  submitText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "right",
    writingDirection: "rtl",
  },
  selector: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectedOption: {
    borderColor: "#cf654c",
    backgroundColor: "#f7eddc",
  },
  phone: {
    writingDirection: "ltr",
    textAlign: "right",
  },
  notice: {
    marginBottom: 12,
    lineHeight: 20,
  },
  description: {
    minHeight: 72,
    paddingVertical: 12,
    textAlignVertical: "top",
  },
  error: {
    color: "#a33c28",
    marginBottom: 10,
    textAlign: "right",
    writingDirection: "rtl",
  },
});
