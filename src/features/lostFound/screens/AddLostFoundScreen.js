import useReturnAfterSave from "../../../shared/hooks/useReturnAfterSave";
import LostFoundPage from "../components/LostFoundPage";
import LostFoundForm from "../components/LostFoundForm";

export default function AddLostFoundScreen({ navigation, route }) {
  const returnAfterSave = useReturnAfterSave(navigation);
  const { kind } = route.params;
  const title = kind === "lost" ? "إعلان حيوان مفقود" : "إعلان حيوان معثور عليه";

  return (
    <LostFoundPage title={title} onBack={navigation.goBack}>
      <LostFoundForm kind={kind} report={null} onSaved={returnAfterSave} />
    </LostFoundPage>
  );
}
