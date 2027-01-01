import { CARD_ALT, shareImage } from "@/app/_ww/og/render";

export const alt = CARD_ALT;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ city: string; ward: string }> }) {
  const { city, ward } = await params;
  return shareImage(city, ward);
}
