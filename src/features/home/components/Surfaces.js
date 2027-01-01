import Svg, { Path } from "react-native-svg";
import LineIcon from "../../../shared/components/LineIcon";
import { tone } from "../../../shared/theme/sage";

export { design, tone, type } from "../../../shared/theme/sage";
export { AtmosphericBackground, FrostedCard } from "../../../shared/components/SageSurfaces";

const paths = {
  Homescreen: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  communityposts: "M4 4H20V20H4Z M8 8H16M8 12H16M8 16H13",
  account: "M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8M4 21C4 12 20 12 20 21",
  search: "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21",
  bell: "M5 10C5 1 19 1 19 10Q19 15 21 17H3Q5 15 5 10M10 20Q12 23 14 20M12 4V2",
  warning: "M10 4Q12 1 14 4L22 18Q23 21 20 21H4Q1 21 2 18ZM12 9V14M12 17V17.3",
  paw: "M5 14Q12 4 19 14C24 22 18 22 12 20C6 22 0 22 5 14M6 10A2 2.8 0 1 1 2 10A2 2.8 0 1 1 6 10M11 5A2 3 0 1 1 7 5A2 3 0 1 1 11 5M17 5A2 3 0 1 1 13 5A2 3 0 1 1 17 5M22 10A2 2.8 0 1 1 18 10A2 2.8 0 1 1 22 10",
};
export function HomeIcon({ name, size = 24, color = tone.forest }) {
  if (!paths[name]) return <LineIcon {...{ name, size, color }} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill={name === "paw" ? color : "none"}
        stroke={color}
        strokeWidth={name === "paw" ? 0 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
