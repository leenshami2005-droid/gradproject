import Svg, { Ellipse, Path } from "react-native-svg";
import { colors } from "../theme/rifqTheme";

const paths = {
  headset:"M3 15v-4a9 9 0 0 1 18 0v6q0 4-5 4h-4M3 11h4v7H5q-2 0-2-2ZM21 11h-4v7h2q2 0 2-2Z",
  history: "M3 12a9 9 0 1 0 3-6L3 9m0-5v5h5m4-2v5l4 2",
  users: "M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2M18 4q5 4 0 7m1 3q4 1 3 7",
  send: "M2 12 22 3l-4 9 4 9L2 12Zm0 0h16",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  sparkles: "M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 1V8M15.5 4.5H22.5",
  chart: "M4 20V12M12 20V4M20 20V8",
  plus: "M12 4v16M4 12h16",
  heart: "M12 21 3.5 12.5C-2 6 6 0 12 6c6-6 14 0 8.5 6.5Z",
  bubble: "M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5Z",
  dots: "M5 12h.2M12 12h.2M19 12h.2",
  store: "M4 11v10h16V11M2 8l2-5h16l2 5a3.3 3.3 0 0 1-6.6 0 3.4 3.4 0 0 1-6.8 0A3.3 3.3 0 0 1 2 8ZM9 21v-7h6v7",
  edit: "M14 5l5 5M4 16L16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1Z",
  shield: "M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5ZM8 12l3 3 5-6",
  logout: "M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5",
  upload: "M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
  calendar: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 15l3 3 5-5",
  inbox: "M3 13l3-9h12l3 9v5q0 2-2 2H5q-2 0-2-2ZM3 13h5l2 3h4l2-3h5",
  clinic: "M2 21h20M5 21V5q0-2 2-2h10q2 0 2 2v16M10 21v-6h4v6M12 6v6M9 9h6",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  back: "M4 12h16m-7-7 7 7-7 7",
  more: "M15 5l-7 7 7 7",
  chat: "M20 12a8 8 0 0 1-12 7l-5 2 1.5-5A8.5 8.5 0 1 1 20 12ZM8 10h8m-8 4h5",
};

export default function LineIcon({ name, size = 20, filled = false, color = colors.green }) {
  if (name === "paw") {
    return <Svg width={size} height={size} viewBox="0 0 24 24">
      <Ellipse cx={4} cy={10} rx={2.2} ry={3.2} transform="rotate(-26 4 10)" fill={colors.ink} />
      <Ellipse cx={9} cy={5} rx={2.4} ry={3.4} transform="rotate(-12 9 5)" fill={colors.ink} />
      <Ellipse cx={15} cy={5} rx={2.4} ry={3.4} transform="rotate(12 15 5)" fill="#cf654c" />
      <Ellipse cx={20} cy={10} rx={2.2} ry={3.2} transform="rotate(26 20 10)" fill={colors.ink} />
      <Path d="M12 10C8 10 4 16 4 19Q4 23 9 21L12 20L15 21Q20 23 20 19C20 16 16 10 12 10Z" fill={colors.ink} />
    </Svg>;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={paths[name]} fill={filled ? color : "none"} stroke={color} strokeWidth={name === "dots" ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>;
}
