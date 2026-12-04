import React from "react";
import ServicePage from "../../components/ServicePage";

const service = {
  title: "الحيوانات المتاحة للتبني",
  tipTitle: "نصيحة اليوم",
  tip: "تذكر أن تبني حيوان أليف هو التزام مدى الحياة.",
  kind: "list",
  pets: [
    {
      name: "مشـمش",
      description: "قطة ودودة، تحب اللعب",
      image:
        "https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=500&q=80",
    },
    {
      name: "صخر",
      description: "كلب مرح، مطعّم",
      image:
        "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=500&q=80",
    },
  ],
};

export default function AdoptionScreen({ navigation }) {
  return <ServicePage navigation={navigation} service={service} />;
}
