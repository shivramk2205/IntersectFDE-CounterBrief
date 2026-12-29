"""Optional independent artifact check using the training environment."""

import json
from pathlib import Path
import sys
import numpy as np
import xgboost as xgb

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from features import sample, schema
from catalog import fingerprint

model = xgb.XGBClassifier(n_jobs=1)
model.load_model(root / "model/lapse.json")
metadata = json.loads((root / "model/evaluation.json").read_text())
assert metadata["fingerprint"] == fingerprint and metadata["schema"] == schema
predictions = json.loads((root / "model/predictions.json").read_text())
keys, x, _ = zip(*sample(5))
values = model.predict_proba(np.asarray(x))[:, 1]
np.testing.assert_allclose(values, [predictions[k]["prob"] for k in keys], rtol=1e-6)
_, x, y = zip(*sample(4))
p = model.predict_proba(np.asarray(x))[:, 1]
from sklearn.metrics import (
    average_precision_score,
    roc_auc_score,
    brier_score_loss,
    confusion_matrix,
)

record = metadata["test"]["metrics"]["XGBoost"]
np.testing.assert_allclose(
    [average_precision_score(y, p), roc_auc_score(y, p), brier_score_loss(y, p)],
    [record[k] for k in ("ap", "auc", "brier")],
    rtol=1e-6,
)
assert confusion_matrix(y, p >= 0.5).tolist() == record["matrix"]
print(len(predictions), "exported predictions and July holdout metrics verified")
