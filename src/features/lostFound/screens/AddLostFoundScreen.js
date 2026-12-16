import LostFoundPage from "../components/LostFoundPage";
import LostFoundForm from "../components/LostFoundForm";

export default function AddLostFoundScreen({ navigation, route }) {
  const { kind } = route.params;
  const title = kind === "lost" ? "إعلان حيوان مفقود" : "إعلان حيوان معثور عليه";

  function returnToList() {
    if (navigation.isFocused()) navigation.goBack();
  }

  return (
    <LostFoundPage title={title} onBack={navigation.goBack}>
      <LostFoundForm kind={kind} report={null} onSaved={returnToList} />
    </LostFoundPage>
  );
}
