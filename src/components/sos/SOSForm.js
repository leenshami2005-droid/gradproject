import React, { useRef, useState } from "react";
import { Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { caseTypeLabels } from "./reportTypes";

const caseTypes = /** @type {import("./reportTypes").SOSCaseType[]} */ (
  Object.keys(caseTypeLabels)
);

/** @param {{ onSubmit: (submission: import("./reportTypes").SOSSubmission) => Promise<boolean>, submitDisabled?: boolean }} props */
export default function SOSForm({ onSubmit, submitDisabled = false }) {
  const [caseType, setCaseType] = useState(
    /** @type {import("./reportTypes").SOSCaseType | null} */ (null)
  );
  const [description, setDescription] = useState("");
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionInFlight = useRef(false);

  const trimmedDescription = description.trim();

  function handleLocationPress() {
    // TODO: Request location permission and read the device location.
    setLocationMessage("تحديد الموقع تلقائياً غير متاح حالياً.");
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
      if (submitted === true) {
        setCaseType(null);
        setDescription("");
        setAttemptedSubmit(false);
        setLocationMessage("");
      }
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
        accessibilityLabel={`نوع الحالة، ${caseType ? caseTypeLabels[caseType] : "اختر نوع الحالة"}`}
        accessibilityState={{ expanded: selectorOpen, disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => setSelectorOpen(!selectorOpen)}
        style={[styles.field, styles.selector]}
      >
        <Text style={styles.fieldText}>
          {caseType ? caseTypeLabels[caseType] : "اختر نوع الحالة"}
        </Text>
        <Text style={styles.locationIcon}>{selectorOpen ? "▴" : "▾"}</Text>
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
        accessibilityLabel="تحديد الموقع تلقائياً"
        onPress={handleLocationPress}
        style={[styles.field, styles.locationField]}
      >
        <Text style={styles.fieldText}>تحديد الموقع تلقائياً</Text>
        <Text style={styles.locationIcon}>⌖</Text>
      </TouchableOpacity>
      {!!locationMessage && (
        <Text accessibilityLiveRegion="polite" style={styles.message}>{locationMessage}</Text>
      )}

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
        accessibilityState={{ busy: isSubmitting, disabled: isSubmitting || submitDisabled }}
        disabled={isSubmitting || submitDisabled}
        onPress={handleSubmit}
        style={styles.submitButton}
      >
        <Text style={styles.submitText}>
          {isSubmitting ? "جارٍ إرسال البلاغ..." : "إرسال البلاغ الآن　🐾"}
        </Text>
      </TouchableOpacity>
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
  locationField: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 72,
  },
  fieldText: {
    color: "#716963",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  locationIcon: {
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
  message: {
    color: "#716963",
    marginBottom: 10,
    textAlign: "right",
    writingDirection: "rtl",
  },
  error: {
    color: "#a33c28",
    marginBottom: 10,
    textAlign: "right",
    writingDirection: "rtl",
  },
});
