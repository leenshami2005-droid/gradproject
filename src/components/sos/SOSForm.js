import React, { useRef, useState } from "react";
import {
  Animated, Keyboard, Modal, PanResponder, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { caseTypeLabels } from "./reportTypes";
import LocationPickerScreen from "../../screens/LocationPickerScreen";

const caseTypes = Object.keys(caseTypeLabels);
const dismissDistance = 100;

export default function SOSForm({ onSubmit, submitDisabled = false, selectedAddress = "" }) {
  const [caseType, setCaseType] = useState(null);
  const [description, setDescription] = useState("");
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [sheetTranslateY] = useState(() => new Animated.Value(0));
  // Block a second tap immediately, before the disabled button renders.
  const submissionInFlight = useRef(false);

  function closeLocationPicker() {
    setModalVisible(false);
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

  const trimmedDescription = description.trim();
  const caseTypeLabel = caseType ? caseTypeLabels[caseType] : "اختر نوع الحالة";
  const isSubmitDisabled = isSubmitting || submitDisabled;
  const address = selectedAddress.trim();
  const locationTitle = address ? "تم تحديد الموقع" : "تحديد موقع الحيوان";
  const locationSubtitle = address ? "اضغط لتغيير الموقع" : "اختر الموقع على الخريطة";
  const pinColor = address ? "#47664b" : "#877b72";

  function openLocationPicker() {
    Keyboard.dismiss();
    sheetTranslateY.setValue(0);
    setModalVisible(true);
  }

  async function handleSubmit() {
    if (submitDisabled || submissionInFlight.current) return;
    setAttemptedSubmit(true);
    if (!caseType || !trimmedDescription) return;

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSelectorOpen(false);
    Keyboard.dismiss();

    try {
      const submitted = await onSubmit({ caseType, description: trimmedDescription });
      if (submitted !== true) return;

      setCaseType(null);
      setDescription("");
      setAttemptedSubmit(false);
    } finally {
      submissionInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <View style={styles.formCard}>
      {/* TODO: Enable this button when photo selection is implemented. */}
      <TouchableOpacity accessibilityRole="button" disabled style={styles.photoButton}>
        <Text style={styles.photoButtonText}>إضافة صورة　▧</Text>
      </TouchableOpacity>

      <Text style={styles.fieldLabel}>نوع الحالة</Text>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`نوع الحالة، ${caseTypeLabel}`}
        accessibilityState={{ expanded: selectorOpen, disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => setSelectorOpen(!selectorOpen)}
        style={[styles.field, styles.selector]}
      >
        <Text style={styles.fieldText}>{caseTypeLabel}</Text>
        <Text style={styles.selectorArrow}>{selectorOpen ? "▴" : "▾"}</Text>
      </TouchableOpacity>

      {selectorOpen && caseTypes.map((value) => (
        <TouchableOpacity
          key={value}
          accessibilityRole="radio"
          accessibilityState={{ checked: caseType === value }}
          onPress={() => {
            setCaseType(value);
            setSelectorOpen(false);
          }}
          style={[styles.field, caseType === value && styles.selectedOption]}
        >
          <Text style={styles.fieldText}>{caseTypeLabels[value]}</Text>
        </TouchableOpacity>
      ))}
      {attemptedSubmit && !caseType && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>اختر نوع الحالة.</Text>
      )}

      <Text style={styles.fieldLabel}>موقع الحالة</Text>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={address ? `${locationTitle}، ${address}` : locationTitle}
        accessibilityHint={locationSubtitle}
        onPress={openLocationPicker}
        style={[styles.field, styles.locationField]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" accessible={false}>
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

      <Text style={styles.fieldLabel}>وصف مختصر للحالة</Text>
      <TextInput
        accessibilityLabel="وصف مختصر للحالة"
        editable={!isSubmitting}
        multiline
        onChangeText={setDescription}
        placeholder="اكتب تفاصيل الحالة..."
        placeholderTextColor="#716963"
        style={[styles.field, styles.fieldText, styles.description]}
        value={description}
      />
      {attemptedSubmit && !trimmedDescription && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>اكتب وصفاً للحالة.</Text>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={isSubmitting ? "جارٍ إرسال البلاغ..." : "إرسال البلاغ الآن"}
        accessibilityState={{ busy: isSubmitting, disabled: isSubmitDisabled }}
        disabled={isSubmitDisabled}
        onPress={handleSubmit}
        style={styles.submitButton}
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
            accessible={false}
            activeOpacity={1}
            onPress={closeLocationPicker}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            accessibilityViewIsModal
            style={[styles.locationSheet, { transform: [{ translateY: sheetTranslateY }] }]}
          >
            {modalVisible && (
              <LocationPickerScreen
                onClose={closeLocationPicker}
                handlePanHandlers={dragHandleResponder.panHandlers}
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
    backgroundColor: "#e88e79",
    borderRadius: 18,
    paddingVertical: 15,
    marginBottom: 16,
  },
  photoButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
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
    direction: "rtl",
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
    textAlign: "center",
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
