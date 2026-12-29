"""Cutoff features use billing only. Missing values have explicit observation flags."""

from catalog import months, shops

schema = [
    "Current units",
    "Current INR",
    "Previous units",
    "Previous INR",
    "Unit change",
    "INR change",
    "Mean units",
    "Unit volatility",
    "Positive frequency",
    "Months since positive",
    "Value per unit",
    "Latest row present",
    "Prior row present",
    "Observed share",
]


def features(bills, i):
    window = [bills.get(m) for m in months[max(0, i - 2) : i + 1]]
    positive = [bool(v and v[1] > 0) for v in window]
    if len(window) < 2 or not any(positive[-2:]):
        return None
    a, b = window[-1] or [0, 0], window[-2] or [0, 0]
    units = [v[0] for v in window if v]
    mean = sum(units) / len(units)
    return [
        *a,
        *b,
        a[0] - b[0],
        a[1] - b[1],
        mean,
        (sum((u - mean) ** 2 for u in units) / len(units)) ** 0.5,
        sum(positive) / len(window),
        positive[::-1].index(True),
        a[1] / a[0] if a[0] > 0 else 0,
        int(window[-1] != None),
        int(window[-2] != None),
        len(units) / len(window),
    ]


def sample(i):
    for k, o in sorted(shops.items()):
        x = features(o["bills"], i)
        if x is not None:
            yield (
                k,
                x,
                int(o["bills"].get(months[i + 1], [0, 0])[1] <= 0)
                if i + 1 < len(months)
                else None,
            )
