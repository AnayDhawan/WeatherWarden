# Center station rotation (exploratory, #62)

This retrospective sensitivity study reuses already inspected datasets and dates. It is not a fresh independent confirmation or a decision to change the shipping TEMP_METHOD. Rotate every eligible ground station as target, using the eight nearest distinct other sites (or all if fewer). Reject targets outside the current observed convex hull; score all candidates on identical pairs. Report both conditional availability among supported folds and overall availability including outside-hull targets.

Use the existing frozen NUS 2025 and DWD 2026 hourly observations and source checks, with the same chronological blocks as the previous studies. NUS: January-April training, May-August calibration, September-December test. DWD spring: January-February, March, April-June. DWD autumn: July-August, September, October-November. No target temperatures from any period are used in that fold's training or calibration. Select using common-support inner leave-one-site-out training MAE, fixed candidate ordering. Median, nearest, IDW powers 1/2/3, fixed 6.5 C/km lapse IDW2, ordinary kriging (NUS ranges .15/.5/1.5 km, DWD 5/15/40 km, nugget .1). Require at least 200 distinct inner calibration hours for an empirical 80% residual radius; assess its actual coverage on test. No interval is qualified by this study. The temporal 7-day moving block bootstrap resamples all sites jointly; repeated sites and timestamps are not independent, and the interval does not quantify geographic transfer.

Reuse the existing source manifests and their licence notes: NUS Lim et al., [Zenodo dataset](https://doi.org/10.5281/zenodo.24040853), CC BY 4.0; DWD Climate Data Center hourly air temperature, [archive](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/air_temperature/), CC BY 4.0. Raw station files are not committed. Use the existing frozen raw directories matching the manifests. Python with numpy, pandas and scipy.

    OPENBLAS_NUM_THREADS=1 python center_rotation.py --nus-root /path/to/ward-field-sprint --dwd-root /path/to/spatial-research --out center-rotation-results.json

No test-site optimizations, no station estimates promoted to observations, no forecast lead verification, no ward or Mumbai accuracy claim.

## Results and limits

| Network / test | Eligible sites | Paired hours across sites | Median MAE (C) | Selected MAE (C) | Nominal 80% interval coverage |
|---|---:|---:|---:|---:|---:|
| NUS Sep-Dec 2025 | 21/32 | 56,290 | .427 | .440 | 75.6% |
| Berlin spring 2026 | 4/10 | 8,736 | .695 | .663 | 82.4% |
| Hamburg spring 2026 | 2/9 | 4,368 | .721 | .630 | 76.7% |
| Munich spring 2026 | 2/10 | 4,368 | 1.207 | 1.282 | 71.5% |
| Berlin autumn 2026 | 4/10 | 1,632 | .612 | .613 | 83.7% |
| Hamburg autumn 2026 | 2/9 | 816 | .609 | .578 | 80.0% |
| Munich autumn 2026 | 2/9 | 816 | 1.069 | 1.095 | 83.8% |

The new NUS center rotation reproduces the prior exploratory comparison, 56,290 pairs versus 56,948 observed eligible-fold target hours and 88,637 observed target hours across all folds. Only 10 of 21 supported sites meet nominal coverage. Median outperforms the tuned candidate on pooled NUS MAE; a paired temporal bootstrap for median-minus-selected error gives [-.0192, -.0094] C. The German spring reconstruction improves in Berlin and Hamburg, is worse in Munich, and does not transfer interval coverage consistently. The autumn archives have incomplete observation support; no claim of full October-November validation. Counts represent site-hours, not independent samples. Low geographic coverage makes population-wide accuracy claims inappropriate. Keep the shipping method and qualification gates unchanged. An independent new dataset and season, including Mumbai station observations, are required before deployment.

Tests: run `OPENBLAS_NUM_THREADS=1 python -m unittest -v test_center_rotation test_bench`. The center's training/calibration readings are perturbed in a synthetic regression test to check isolation.
