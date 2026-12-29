"""Optional offline build step. Runtime needs only the exported artifacts."""

import json

import numpy as np
import xgboost as xgb
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    roc_auc_score,
)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from catalog import ROOT, fingerprint
from features import sample, schema

out = ROOT / "model"
config = dict(
    max_depth=2,
    n_estimators=40,
    learning_rate=0.07,
    min_child_weight=8,
    random_state=42,
    n_jobs=1,
    tree_method="hist",
    device="cpu",
)


def data(*cuts):
    keys, x, y = zip(*(r for i in cuts for r in sample(i)))
    return list(keys), np.array(x), np.array(y)


def evaluate(p, y):
    order = np.argsort(-p, kind="stable")
    both = len(set(y)) > 1
    return dict(
        p10=float(y[order[:10]].mean()),
        p20=float(y[order[:20]].mean()),
        r20=float(y[order[:20]].sum() / y.sum()) if y.sum() else None,
        ap=float(average_precision_score(y, p)) if both else None,
        auc=float(roc_auc_score(y, p)) if both else None,
        brier=float(brier_score_loss(y, p)),
        matrix=confusion_matrix(y, p >= 0.5, labels=[0, 1]).tolist(),
    )


def fit(cut):
    _, x, y = data(*range(1, cut))
    _, z, t = data(cut)
    lr = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(x, y)
    model = xgb.XGBClassifier(**config).fit(x, y)
    scores = {
        "Decline rule": (z[:, 0] < z[:, 2]).astype(float),
        "Logistic": lr.predict_proba(z)[:, 1],
        "XGBoost": model.predict_proba(z)[:, 1],
    }
    return dict(
        train=len(y),
        n=len(t),
        prevalence=float(t.mean()),
        metrics={k: evaluate(p, t) for k, p in scores.items()},
    ), model


validation, _ = fit(3)
v = validation["metrics"]
# Gate frozen before looking at July.
active = all(
    v["XGBoost"]["ap"] >= v[k]["ap"] + 0.03
    and v["XGBoost"]["p20"] >= v[k]["p20"]
    and v["XGBoost"]["brier"] <= v[k]["brier"]
    for k in ["Logistic", "Decline rule"]
)
test, model = fit(4)
model.save_model(out / "lapse.json")
keys, x, _ = data(5)
values = model.get_booster().predict(xgb.DMatrix(x), pred_contribs=True)
risk = {
    k: dict(
        prob=float(p),
        support=float(row[-1]),
        drivers=[
            [schema[j], float(row[j]), float(c[j])]
            for j in np.argsort(-abs(c[:-1]))[:3]
        ],
    )
    for k, p, c, row in zip(keys, model.predict_proba(x)[:, 1], values, x)
}
for name, obj in [
    ("predictions", risk),
    (
        "evaluation",
        dict(
            validation=validation,
            test=test,
            active=active,
            fingerprint=fingerprint,
            config=config,
            schema=schema,
        ),
    ),
]:
    (out / (name + ".json")).write_text(json.dumps(obj, indent=2, allow_nan=False))
print(active, validation, test)
