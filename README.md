# V6-Token-Launch-Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/masaanz/V6-Token-Launch-Radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/masaanz/V6-Token-Launch-Radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar V6 — Deterministic pre-token launch valuation (`OLS log10-TVL` size curve on 75 clean comps, Walk-Forward median miss `x1.50`, LOO `x2.49`, nested LOO honesty bands `48.0% / 77.3%`), strict out-of-fold L2 logistic launch-odds model (`509 peers`, 10-Fold Brier `0.147` / AUC `0.859`), 200 joint bootstrap rank intervals, exact 758/758 protocol accounting with zero set-aside leaks, and exact-sum 6-step farming economics.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
