import Image from "next/image";
import type { WardIconName, WeatherIconName } from "./iconNames";

export type PixelIconProps =
  | { set: "weather"; name: WeatherIconName; scale?: 1 | 2 | 3 | 4 | 6; label?: string }
  | { set: "ward"; name: WardIconName; scale?: 1 | 2 | 3 | 4 | 6; label?: string };

/** A 16 x 16 brand icon at a whole-number scale (x2 = 32 px, x3 = 48 px). No `label` means decorative. */
export default function PixelIcon({ set, name, scale = 2, label }: PixelIconProps) {
  const size = 16 * scale;
  return (
    <Image
      className="ww-pxicon"
      src={`/brand/product/${set}-icons/${name}.svg`}
      alt={label ?? ""}
      width={size}
      height={size}
      unoptimized
    />
  );
}
