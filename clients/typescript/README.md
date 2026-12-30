# weatherwarden (TypeScript)

Client for the [WeatherWarden API](https://weather-warden.vercel.app/docs/api). Not published yet.

```ts
import { WeatherWarden } from "weatherwarden";

const ww = new WeatherWarden(); // or new WeatherWarden({ apiKey })
const snapshot = await ww.city("mumbai");
console.log(snapshot.now, snapshot.attribution);
```

Methods: `cities`, `city`, `hourly`, `daily`, `airQuality`, `accuracy`, `ward`. An error answer throws `WeatherWardenError`
with `status`, `code` and `retryAfterSeconds`. Show the `attribution` lines wherever you show the data.

```
npm ci && npm run build && npm test && npm pack --dry-run
```
