import Svg, { Ellipse, Path } from "react-native-svg";
import { tone } from "../theme/sage";

export default function AnimalMark({ size = 94 }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
    >
      <Ellipse
        cx="31"
        cy="46"
        rx="11"
        ry="15"
        rotation="-28"
        origin="31, 46"
        fill={tone.forest}
      />

      <Ellipse
        cx="50"
        cy="30"
        rx="11"
        ry="16"
        rotation="-8"
        origin="50, 30"
        fill={tone.forest}
      />

      <Ellipse
        cx="73"
        cy="31"
        rx="11"
        ry="16"
        rotation="10"
        origin="73, 31"
        fill={tone.sos}
      />

      <Ellipse
        cx="91"
        cy="48"
        rx="10.5"
        ry="14.5"
        rotation="29"
        origin="91, 48"
        fill={tone.forest}
      />

      <Path
        d="M27 91c3-14 16-31 34-31 17 0 30 17 33 31 2 9-5 15-14 12-7-3-12-6-19-6s-13 4-20 6c-9 3-16-3-14-12Z"
        fill={tone.forest}
      />
    </Svg>
  );
}

// مسارات الموجات نفسها من ملف CSS الأصلي
