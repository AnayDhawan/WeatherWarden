# Ward snapshot (W1-22)

A ward has no values of its own. No source measures or models a ward yet, so the ward snapshot is the city snapshot around it, labelled so nobody reads it as ward data. Code: `web/src/lib/data/ward/ward.ts` (`buildWardSnapshot`). The API route `GET /api/v1/city/<slug>/ward/<id>` and the ward page use it.

## Shape

```ts
type WardSnapshot = {
  schema: 1;
  city: string;                                  // slug
  ward: { id: string; name: string; areas: string[] };
  basis: "city";                                 // the only value: every number below is the city's
  asOf: string; generatedAt: string; tz: string; // as in the city snapshot
  modelled: boolean;                             // true when any value shown is a model value
  temperature: { tempC: number; feelsC?: number; kind: "observed" | "modelled"; method: string;
                 n: number; ageMin: number; nearestStationKm: number | null };
  wind: { windKmh: number; gustKmh?: number; windDirDeg: number; kind: "observed" | "modelled" };
  humidity: { rhPct: number; kind: "observed" | "modelled" } | null;
  aq: CitySnapshot["aq"];                        // kind observed, modelled or none; nearestStationKm is the air quality station
  condition: SceneCondition;
  provenance: Provenance[];                      // the city's, unchanged
};
```

## Rules

- No ward-level value is made up. There is no `hvi`, rank or per-ward number, and a test fails if a key like that appears.
- `nearestStationKm` is the distance from the city reference point (not from the ward) to the nearest station behind the temperature. It is `null`, never a guess, when the temperature is modelled.
- `modelled` is true when temperature, wind, humidity or air quality is a model value. An air quality block of kind `none` has no value and does not count.
- When ward-level data exists it gets its own `basis` value and its own fields; `"city"` will keep meaning what it means now.

## Contract change behind it (QW4)

The city snapshot gained two optional fields in `now`: `temp.nearestStationKm` and `basis` (`temp`, `wind`, `rh`, each `observed` or `modelled`). Both are set on every new snapshot; a snapshot saved before them still builds a ward snapshot, with the cautious label "modelled" for wind and humidity. BUILD_PLAN section 4.2 has the new type.
