import math
from datetime import date
from itertools import permutations
from time import perf_counter

from catalog import SPEED, VISIT, distance, months

WEIGHTS = {
    "Due": 60,
    "Decline": 30,
    "Reactivate": 20,
    "Potential": 10,
    "Visit gap": 8,
    "Risk": 12,
}
METHODS = ["Nearest", "Greedy", "Beam"]


def require(ok, message="Check the submitted values."):
    if not ok:
        raise ValueError(message)


def priority(o, today, weights, active):
    bills = o["bills"]
    prev, last = [bills.get(m) for m in months[-2:]]
    due = any(not t["done"] and t["due"] <= today for t in o["tasks"])
    positive = [m in bills and bills[m][1] > 0 for m in months]
    loss = max(0, prev[0] - last[0]) if prev and last else 0
    decline = min(1, loss / max(1, abs(prev[0]))) if prev else 0
    reactivate = any(positive[:-2]) and not any(positive[-2:])
    potential = min(
        1, max([0] + [v[0] for m, v in bills.items() if m != months[-1]]) / 40
    )
    days = [v["day"] for v in o["history"]] + [v["stamp"][:10] for v in o["visits"]]
    gap = (
        min(
            1,
            max(0, (date.fromisoformat(today) - date.fromisoformat(max(days))).days)
            / 90,
        )
        if days
        else 0
    )
    risk = o.get("risk")
    # Share one deterioration channel instead of adding correlated risk and decline.
    prediction = (
        risk["prob"] * risk["support"] if risk and active and not reactivate else 0
    )
    values = [
        int(due),
        0 if reactivate else decline,
        int(reactivate),
        potential,
        gap * (1 if o["visits"] else 0.5),
        prediction,
    ]
    scores = {k: round(weights[k] * v, 1) for k, v in zip(WEIGHTS, values)}
    scores["Risk"] = round(max(0, scores["Risk"] - scores["Decline"]), 1)
    return scores


def options(area, p):
    start = p.get("start") or next(k for k, o in area.items() if o["xy"])
    require(start in area and area[start]["xy"], "Choose an origin with coordinates.")
    cfg = dict(start=start, method=p.get("method", "Greedy"))
    require(cfg["method"] in METHODS + ["Auto"])
    for key, default, low, high in [
        ("budget", 90, 0, 1440),
        ("limit", 5, 1, 5),
        ("service", VISIT, 1, 180),
        ("speed", SPEED, 1, 150),
    ]:
        value = float(p.get(key, default))
        require(
            low <= value <= high and (key == "speed" or value.is_integer()),
            f"{key} must be between {low} and {high}.",
        )
        cfg[key] = value if key == "speed" else int(value)
    for key in ("pins", "skip"):
        require(isinstance(p.get(key, []), list))
        cfg[key] = sorted(set(p.get(key, [])))
        require(all(k in area and area[k]["xy"] for k in cfg[key]))
    require(
        len(cfg["pins"]) <= cfg["limit"], "Remove a pin or increase the stop limit."
    )
    require(not set(cfg["pins"]) & set(cfg["skip"]))
    w = p.get("weights", WEIGHTS)
    require(
        set(w) == set(WEIGHTS)
        and all(isinstance(x, int) and 0 <= x <= 100 for x in w.values())
    )
    return dict(**cfg, weights=w)


def points(o):
    return (
        sum(o["scores"].values()) if isinstance(o["scores"], dict) else sum(o["scores"])
    )


def portfolio(area, cfg, samples=None):
    tick = perf_counter()
    candidates = []
    for method in METHODS:
        candidate = solve(area, dict(cfg, method=method), samples=samples)
        candidates.append(dict(candidate, method=method))
    best = min(
        candidates, key=lambda x: (-x["points"], x["total"], x["travel"], x["route"])
    )
    return dict(
        best,
        selected=best["method"],
        comparisons=candidates,
        runtime=round((perf_counter() - tick) * 1000, 3),
    )


def solve(area, cfg, fixed=None, samples=None):
    if cfg["method"] == "Auto" and fixed is None:
        return portfolio(area, cfg)
    tick = perf_counter()
    start, service, speed, budget, method = [
        cfg[k] for k in ("start", "service", "speed", "budget", "method")
    ]
    pins = set(cfg["pins"])
    require(
        not any(area[k].get("completed") for k in pins),
        "This visit was already recorded today.",
    )

    def km(route):
        return sum(distance(a, b) for a, b in zip((start,) + route, route))

    def cost(route):
        return len(route) * service + km(route) * 60 / speed

    def score(route):
        return round(sum(points(area[k]) for k in route), 1)

    def rank(route):
        return (-score(route), cost(route), route)

    def result(route):
        minutes = cost(route)
        return dict(
            start=start,
            route=list(route),
            total=math.ceil(minutes),
            travel=round(minutes - len(route) * service, 1),
            legs=[round(distance(a, b), 2) for a, b in zip((start,) + route, route)],
            points=score(route),
            due=sum(
                sum(
                    not t["done"] and t["due"] <= area[k]["today"]
                    for t in area[k].get("tasks", [])
                )
                for k in route
            ),
            runtime=round((perf_counter() - tick) * 1000, 3),
            violations=int(minutes > budget),
        )

    if fixed is not None:
        return result(tuple(fixed))
    route = min(permutations(sorted(pins)), key=cost)
    if cost(route) > budget:
        return dict(**result(()), conflict=math.ceil(cost(route)))
    pool = sorted(
        k
        for k, o in area.items()
        if o["xy"]
        and not o.get("completed")
        and k != start
        and k not in cfg["skip"]
        and k not in pins
        and points(o) > 0
        and o["status"] not in ("Hold", "Inactive")
    )

    def record(route):
        if samples is not None and route:
            samples.append(dict(result(route), method=method, limit=len(route)))

    record(route)
    frontier = [route]
    while len(route) < cfg["limit"]:
        choices = {}
        for r in frontier:
            base = cost(r)
            for k in pool:
                if k in r:
                    continue
                for i in range(len(r) + 1):
                    trial = r[:i] + (k,) + r[i:]
                    extra = cost(trial) - base
                    if base + extra > budget or cost(trial) > budget:
                        continue
                    if method == "Nearest":
                        # Append nearest feasible neighbour after mandatory pins.
                        if i != len(r):
                            continue
                        choices[trial] = (extra, k)
                    elif method == "Greedy":
                        choices[trial] = (-points(area[k]) / extra, k, i)
                    else:
                        choices[trial] = rank(trial)
        if not choices:
            break
        frontier = sorted(choices, key=choices.get)[: 12 if method == "Beam" else 1]
        route = frontier[0]
        record(route)
    return result(route)
