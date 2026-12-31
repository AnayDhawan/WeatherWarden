# Physical feature ablation: exploratory, not a deployment qualification

Same NUS 2025 ground stations and holdout months as README.md; this is a retrospective extension after viewing earlier results, not a fresh independent test. No Mumbai evidence. Hourly temperatures and measured winds from the original NUS CC BY 4.0 dataset. ESA WorldCover 2021 v200 land cover at 10 m (© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021), CC BY 4.0; https://esa-worldcover.org/en/data-access). Tile source:
```sh
curl -fL 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N00E102_Map.tif' -o raw/worldcover.tif
```
The SHA-256 is fixed in ablate.py and ablation-results.json. Raster and raw source observations not committed. Python dependencies numpy, scipy, pandas, rasterio (1.5.2 used). With the frozen station CSVs per README, run `OPENBLAS_NUM_THREADS=1 python -m unittest -v test_ablate test_bench` and `OPENBLAS_NUM_THREADS=1 python ablate.py`.

Model: baseline IDW2, augmented by ridge regression (fixed penalty 0.01 * training-pair count, standardized features without intercept). Four static contrasts: target feature minus weighted anchor feature (elevation km; distance km to largest component of mapped permanent water touching the south edge of the buffered study window, a coastal proximity proxy not verified shoreline; vegetation-class fraction and built-up-class fraction in a 200 m ground radius). Each has constant, sine and cosine hour terms. Wind features are along/cross products of mean observed anchor wind vector with target-minus-weighted-anchor position. No held-out station measurements, wind or temperature enter features. Built-up is not building height/density; vegetation cover is not NDVI; land cover precedes the study by four years, and correlated proxies cannot identify causal effects. Complete-case source wind support is required for every method, including baseline; restrict target to observed, inside source hull, common support.

Two distinct geometries per density. Fit Jan to Apr on anchor-only leave-one-site-out residuals; select candidate in first half of May to Aug on anchor-only holdouts; calculate 80% residual radius on second half; test Sep to Dec on entirely held-out target stations. Test period and network used in previous exploratory work. Candidate set full, each leave-one-group-out, each group alone, and baseline. No model selected from test errors. Pair counts include repeated sites/times across geometries, not independent samples.

| Candidate | 8 anchors (85,457 pairs) MAE C | 16 anchors (74,563 pairs) MAE C |
|---|---:|---:|
| IDW2 | .43622 | .46095 |
| all physical terms | .56046 | .44569 |
| minus elevation | .44390 | .45702 |
| minus water proximity | .63798 | .43992 |
| minus vegetation | .56102 | .44560 |
| minus built-up | .56102 | .44577 |
| minus wind | .55584 | .44531 |
| calibration-selected | .53319 | .44664 |

Full model worsened eight-anchor MAE 28.5%, improved sixteen-anchor MAE 3.3%. Calibration-selected model worsened eight-anchor MAE 22.2%, improved sixteen-anchor MAE 3.1%. Four geometry-level marginal interval coverage values .911, .870, .849, .834; these do not establish spatial, station-conditional, city-transfer, or areal calibration. Best isolated vegetation/built-up terms are highly confounded and hindsight comparisons cannot be used to select production. Different densities also hold out different targets. Do not activate physical correction on this evidence. Need locally qualified Mumbai reference measurements, truly new time/site blocks, and representative ward ground truth.

## Additional DWD time holdout (not a fresh city or independent spatial network)

Frozen three station-only candidates: median, IDW2, fixed 6.5 C/km lapse IDW2. Previously unused December 2025 hours from the existing frozen DWD station archives (Berlin, Hamburg, Munich). July to September anchor-only spatial leave-one-out candidate selection; October to November anchor-only residual calibration; December held-out-site test, inside hull only. Same metadata, source archive hash and QC rules as previously published spatial benchmark. Reproduce using the frozen original spatial research bundle (containing benchmark.py, dwd_manifest.json, station_plan.json, raw DWD zip files): `OPENBLAS_NUM_THREADS=1 python dwd_december.py /path/to/spatial-research`. Source data: DWD Climate Data Center, hourly air temperature archives, https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/air_temperature/ . New-time split, not independent geography and not prospective.

5,952 paired station-hours at eight inside-hull held-out stations across three cities. Median MAE 0.62472 C, IDW2 0.54092 C, fixed lapse 0.47279 C, training-selected 0.53094 C. Training-selected improvement over median 15.0%; fixed lapse is a hindsight comparator, not a new selected production model. Pooled nominal 80% interval coverage 80.71% but individual station coverage ranges 65.2 to 90.9%; no independent spatial or area-coverage claim. December is not a new season-independent trial for Mumbai. Keep local estimators disabled.
