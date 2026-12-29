import Image from "next/image";

/**
 * A city's picture: the drawn scene, rendered once to a small PNG (npm run city:art). There is one for day and one for night; the shell's
 * theme (see ww.css) shows the right one, and the hidden one is never downloaded. The picture is decorative, the city's name is always
 * written next to it. 320 x 180, one pixel per cell, shown crisp.
 */
export default function CityArt({ slug, className }: { slug: string; className?: string }) {
  const cls = (look: string) => `ww-cityart ww-cityart--${look}${className ? ` ${className}` : ""}`;
  return (
    <>
      <Image className={cls("day")} src={`/city-art/${slug}-day.png`} alt="" width={320} height={180} unoptimized loading="lazy" />
      <Image className={cls("night")} src={`/city-art/${slug}-night.png`} alt="" width={320} height={180} unoptimized loading="lazy" />
    </>
  );
}
