import React from "react";
import ServicePage from "../../components/ServicePage";

const service = {
  title: "الحيوانات المفقودة والمعثور عليها",
  tipTitle: "نصيحة سريعة",
  tip: "تأكد من تضمين صورة واضحة وتفاصيل دقيقة.",
  kind: "list",
  pets: [
    {
      name: "قطة شيرازية",
      description: "مفقودة في خلدا · برتقالي وأبيض",
      image:
        "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=500&q=80",
    },
    {
      name: "كلب هاسكي",
      description: "مفقود في خلدا · أبيض ورمادي",
      image:
        "https://images.unsplash.com/photo-1605568427561-40dd23c2acea?auto=format&fit=crop&w=500&q=80",
    },
  ],
};

export default function LostFoundScreen({ navigation }) {
  return <ServicePage navigation={navigation} service={service} />;
}
