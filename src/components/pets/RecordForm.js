import { useState } from "react";
import { View } from "react-native";
import Button from "../common/Button";
import Copy from "../common/Copy";
import FilterTabs from "../common/FilterTabs";
import FormInput from "../common/FormInput";
import { categories, vaccineStatuses } from "../../features/pets/mockData";
import { styles } from "../../theme/petsTheme";

const dateInput = { placeholder: "YYYY-MM-DD", maxLength: 10, autoCorrect: false };

export default function RecordForm({ vaccine, onCancel }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [nextDose, setNextDose] = useState("");

  function handleSave() {
    // TODO: Save the health record or vaccination using the form fields.
  }

  return (
    <View style={styles.stack}>
      <FormInput label={vaccine ? "اسم اللقاح" : "عنوان السجل"} value={title} onChangeText={setTitle} maxLength={100} />
      <View>
        <Copy bold>{vaccine ? "حالة التطعيم" : "الفئة"}</Copy>
        <FilterTabs options={vaccine ? vaccineStatuses : categories}
          value={vaccine ? status : category} onChange={vaccine ? setStatus : setCategory} />
      </View>
      <FormInput label={vaccine ? "تاريخ التطعيم" : "تاريخ السجل"} value={date} onChangeText={setDate} {...dateInput} />
      {vaccine && <FormInput label="تاريخ الجرعة التالية" value={nextDose} onChangeText={setNextDose} {...dateInput} />}
      <FormInput label={vaccine ? "ملاحظات" : "الوصف"} value={description} onChangeText={setDescription} multiline maxLength={800} />
      <Button label="حفظ" onPress={handleSave} />
      <Button label="إلغاء" tone="gold" onPress={onCancel} />
    </View>
  );
}
