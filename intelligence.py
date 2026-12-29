"""Read-only route experiments. No simulated event is written to the visit log."""

from math import ceil
from random import Random
from time import perf_counter

from catalog import distance
from routing import portfolio, require

TRIALS = 1000


def frontier(routes):
    """Retain non-dominated sampled routes for priority vs planned time."""
    best = -1
    result = []
    for r in sorted(
        routes, key=lambda x: (x["total"], -x["points"], x["travel"], x["route"])
    ):
        if r["route"] and r["points"] > best:
            result.append(r)
            best = r["points"]
    return result


def scenario(cfg, route, controls):
    # Shared random numbers by leg position make comparisons reproducible.
    rng = Random(2205)
    legs = [
        distance(a, b) * 60 / cfg["speed"]
        for a, b in zip([cfg["start"]] + route, route)
    ]
    service = cfg["service"]
    delay, extra, absent = [controls[k] for k in ("delay", "extra", "absent")]
    elapsed = 0
    timeline = []
    for code, leg in zip(route, legs):
        elapsed += leg * (1 + delay / 100)
        arrival = elapsed
        elapsed += service + extra
        timeline.append(
            dict(
                code=code,
                arrive=round(arrival, 1),
                depart=round(elapsed, 1),
                late=elapsed > cfg["budget"],
            )
        )
    times = []
    successes = ontime = contacts = 0
    for _ in range(TRIALS):
        minutes = 0
        reached = 0
        traffic = 1 + rng.random() * delay / 100
        for leg in legs:
            minutes += leg * traffic
            available = rng.random() >= absent / 100
            overrun = rng.random() * extra
            minutes += service + overrun if available else min(service, 3)
            reached += available and minutes <= cfg["budget"]
        times.append(minutes)
        contacts += reached
        ontime += minutes <= cfg["budget"]
        successes += reached == len(route)
    times.sort()
    return dict(
        timeline=timeline,
        ontime=round(100 * ontime / TRIALS, 1),
        success=round(100 * successes / TRIALS, 1),
        contacts=round(contacts / TRIALS, 2),
        p90=ceil(times[ceil(0.9 * TRIALS) - 1]),
        buffer=max(0, ceil(times[ceil(0.9 * TRIALS) - 1]) - cfg["budget"]),
    )


def profile(db, territory):
    """Show equivalent lookups, including row transfer and materialization."""
    sql = "SELECT code FROM outlets WHERE town=? ORDER BY code"
    start = perf_counter()
    rows = db.execute("SELECT code,town FROM outlets ORDER BY code").fetchall()
    baseline = [r[0] for r in rows if r[1] == territory]
    scan = (perf_counter() - start) * 1000
    start = perf_counter()
    hits = [r[0] for r in db.execute(sql, (territory,))]
    indexed = (perf_counter() - start) * 1000
    require(hits == baseline, "Territory lookup mismatch.")
    return dict(
        rows=len(rows),
        matched=len(hits),
        scan=round(scan, 3),
        indexed=round(indexed, 3),
        plan=[r[3] for r in db.execute("EXPLAIN QUERY PLAN " + sql, (territory,))],
    )


def experiment(db, territory, area, cfg, p):
    controls = {}
    for name, default, limit in [
        ("delay", 40, 200),
        ("extra", 6, 60),
        ("absent", 10, 100),
    ]:
        n = float(p.get(name, default))
        require(0 <= n <= limit and n.is_integer(), "Check scenario assumptions.")
        controls[name] = int(n)
    before = distance.cache_info()
    samples = []
    winner = portfolio(area, cfg, samples)
    require(
        not winner.get("conflict"),
        "The pins exceed the budget. Increase time or remove a pin.",
    )
    after = distance.cache_info()
    choices = frontier(samples)
    require(choices, "No stop fits. Increase the time budget or review exclusions.")
    for route in choices:
        route.update(scenario(cfg, route["route"], controls))
    return dict(
        controls=controls,
        trials=TRIALS,
        choices=choices,
        winner=winner["selected"],
        comparisons=winner["comparisons"],
        elapsed=winner["runtime"],
        samples=len(samples),
        hits=after.hits - before.hits,
        misses=after.misses - before.misses,
        query=profile(db, territory),
    )
