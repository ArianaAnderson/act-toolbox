"""Sample-size checks for VALIDATION_PLAN.md, by simulation.

Purpose: shows how often the study would succeed if the assumptions are true.
Run:     python3 docs/validation_sample_size.py   (needs numpy and scipy)
Scores are in standard deviation (SD) units. No participant data is used.
"""
from math import sqrt

import numpy as np
from scipy.stats import f as f_dist, nct, t as t_dist

rng = np.random.default_rng(20261229)  # fixed, so results repeat


def icc_lower(scores):
    """Lower end of the 95% interval for ICC(A,1): two-way, absolute agreement,
    one rater (McGraw and Wong 1996). scores has one row for each person."""
    n, k = scores.shape
    grand, rows, cols = scores.mean(), scores.mean(1), scores.mean(0)
    msr = k * ((rows - grand) ** 2).sum() / (n - 1)          # between people
    msc = n * ((cols - grand) ** 2).sum() / (k - 1)          # between scorers
    mse = ((scores - rows[:, None] - cols + grand) ** 2).sum() / ((n - 1) * (k - 1))
    icc = (msr - mse) / (msr + (k - 1) * mse + k * (msc - mse) / n)
    a = k * icc / (n * (1 - icc))
    b = 1 + k * icc * (n - 1) / (n * (1 - icc))
    df = (a * msc + b * mse) ** 2 / ((a * msc) ** 2 / (k - 1) + (b * mse) ** 2 / ((n - 1) * (k - 1)))
    f_value = f_dist.ppf(0.975, n - 1, df)
    return n * (msr - f_value * mse) / (f_value * (k * msc + (k * n - k - n) * mse) + n * msr)


def agreement_power(n, icc, bias, target, repeats=4000):
    """Chance that the lower limit is above target. bias is the average gap
    between the automatic and human score."""
    wins = 0
    for _ in range(repeats):
        true = rng.normal(0, sqrt(icc), n)
        human = true + rng.normal(0, sqrt(1 - icc), n)
        automatic = true + bias + rng.normal(0, sqrt(1 - icc), n)
        wins += icc_lower(np.c_[human, automatic]) > target
    return wins / repeats


def equivalence_power(n, correlation, margin, repeats=20000):
    """Chance that the 90% interval for the remote minus in-person difference
    is inside the margin, if the true difference is 0 (two one-sided tests)."""
    gaps = rng.normal(0, sqrt(2 * (1 - correlation)), (repeats, n))
    mean = gaps.mean(1)
    half = t_dist.ppf(0.95, n - 1) * gaps.std(1, ddof=1) / sqrt(n)
    return ((mean - half > -margin) & (mean + half < margin)).mean()


def group_power(per_group, effect):
    """Power of a two-sided t test at 5% for a group difference in SDs."""
    df = 2 * per_group - 2
    cut = t_dist.ppf(0.975, df)
    shift = effect * sqrt(per_group / 2)
    return 1 - nct.cdf(cut, df, shift) + nct.cdf(-cut, df, shift)


if __name__ == "__main__":
    n = 128  # people who finish
    print("Scoring agreement, true ICC 0.95, lower limit above 0.90")
    for bias in (0, 0.1, 0.2):
        print(f"  average gap {bias} SD: {agreement_power(n, 0.95, bias, 0.90):.0%}")
    print("Remote equals in person, margin 0.3 SD")
    for r in (0.55, 0.6, 0.7, 0.8):
        print(f"  correlation {r}: {equivalence_power(n, r, 0.3):.0%}")
    print("Two groups of 64")
    for effect in (0.4, 0.5, 0.6):
        print(f"  difference {effect} SD: {group_power(n // 2, effect):.0%}")
