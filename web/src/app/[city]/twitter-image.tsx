import { CARD_ALT, shareImage } from "@/app/_ww/og/render";

export const alt = CARD_ALT;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// The card shows its own data date, so an hour of lag is honest. The page revalidates on the same clock.
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  return shareImage(city);
}
