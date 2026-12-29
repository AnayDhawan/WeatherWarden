# weatherwarden (Python)

Client for the [WeatherWarden API](https://weather-warden.vercel.app/docs/api). Standard library only. Not published yet.

```python
from weatherwarden import WeatherWarden

ww = WeatherWarden()  # or WeatherWarden(api_key=...)
snapshot = ww.city("mumbai")
print(snapshot["now"], snapshot["attribution"])
```

Methods: `cities`, `city`, `hourly`, `daily`, `air_quality`, `accuracy`, `ward`. An error answer raises
`WeatherWardenError` with `status`, `code` and `retry_after_seconds`. Show the `attribution` lines wherever you show the data.

```
PYTHONPATH=src python3 -m unittest discover tests
```
