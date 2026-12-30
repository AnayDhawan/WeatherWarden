// Where the strip on a ward page looks into the city picture. The picture is 16:9 and the strip about 8 times wider than tall, so most of the picture is cropped.
// The number is the height, as a fraction of the picture (0 is the top edge, 1 the bottom), that sits in the middle of the strip: the skyline, not the sky or the foreground.
// Read off the 16 baked pictures in public/city-art (npm run city:art). A city that is not listed gets the middle.

const FOCUS: Record<string, number> = {
  bengaluru: 0.46,
  berlin: 0.4,
  delhi: 0.36,
  dubai: 0.62,
  london: 0.4,
  "mcmurdo-antarctica": 0.5,
  melbourne: 0.5,
  mumbai: 0.48,
  nairobi: 0.44,
  "new-york-city": 0.3,
  paris: 0.42,
  "rio-de-janeiro": 0.3,
  "san-francisco": 0.4,
  singapore: 0.4,
  stockholm: 0.52,
  sydney: 0.52,
};

export function artFocus(slug: string): number {
  return FOCUS[slug] ?? 0.5;
}
