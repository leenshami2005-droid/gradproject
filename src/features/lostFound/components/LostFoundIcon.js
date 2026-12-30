import Svg, { Circle, Path } from "react-native-svg";

const outlines = {
  back: "M4 12H20M13 5L20 12L13 19",
  search: "M17 17L22 22M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  filter: "M2 4Q2 3 3 3H21Q23 3 21 5L14 13V21L10 18V13L2 4Z",
  plus: "M12 3V21M3 12H21",
  reports: "M5 2H14L20 8V22H5ZM14 2V8H20M8 8H10M8 12H16M8 16H13",
};

export default function LostFoundIcon({ name, size = 20, color = "#a77754" }) {
  let symbol;
  if (name === "paw") {
    symbol = (
      <>
        <Circle cx="4" cy="10" r="2.5" fill={color} />
        <Circle cx="9" cy="5.5" r="2.8" fill={color} />
        <Circle cx="15.5" cy="5.5" r="2.8" fill={color} />
        <Circle cx="20.5" cy="10" r="2.5" fill={color} />
        <Path fill={color} d="M5 18Q5 16 9 12Q12 8 15 12Q22 19 17 21C15 22 14 20 12 20S9 22 7 21Q5 21 5 18Z" />
      </>
    );
  } else if (name === "whatsapp") {
    symbol = (
      <>
        <Path d="M3.6 17A10 10 0 1 1 7 20.6L2 22Z" fill="none" stroke={color} strokeWidth={1.8} />
        <Path fill={color} d="M8 6.5Q8.8 6 9.2 7L10.4 9.5Q10.6 10 9.5 11.1Q10.8 13.5 13.3 14.4L14.5 13Q14.8 12.7 15.4 13L17.8 14.2Q18.3 14.5 17.8 15.8Q17 17.7 14.6 17.3Q10 16.4 7 11.7Q5 8.5 8 6.5Z" />
      </>
    );
  } else if (name === "pin") {
    symbol = <Path fill={color} fillRule="evenodd" d="M12 23Q3 14 3 10a9 9 0 1 1 18 0Q21 14 12 23ZM12 6a3.6 3.6 0 1 0 0 7.2A3.6 3.6 0 0 0 12 6Z" />;
  } else {
    symbol = <Path d={outlines[name]} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />;
  }

  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>{symbol}</Svg>;
}
