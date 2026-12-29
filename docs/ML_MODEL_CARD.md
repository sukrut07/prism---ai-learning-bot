# Learning estimates and model experiments

PRISM uses two distinct kinds of numerical models. Learning GPS updates an estimate from independent attempts. Playgrounds fits models on synthetic data for learners to inspect. The two data paths are separate.

## Learning GPS

[The update function](../backend/practice.py) starts each concept at 0.20. It assumes a learner who knows the concept slips with probability 0.10 and a learner who does not know it guesses correctly with probability 0.20. The probability of learning after a response is set to 0.10.

For a correct response and prior `p`, the posterior is `0.9p / (0.9p + 0.2(1-p))`. For an incorrect response, use `0.1p / (0.1p + 0.8(1-p))`. The next prior is `posterior + 0.1(1-posterior)`. A first correct answer therefore moves the estimate from 0.20 to about 0.5765. A first incorrect answer moves it to about 0.1273.

[Independent checks](../backend/learning.py) update the learner’s concept history within the notebook. Guided practice and recall self-ratings are separate. The passport criterion is two correct independent responses in a row. It does not depend on a fitted probability threshold. The recovery rule can send a learner from Dijkstra back to path weights, then return them to another check.

Parameters were chosen for demonstration. The model has no explicit forgetting term. Repeated questions, guesses and small histories can distort estimates. Do not use them for placement or high-stakes grading. A calibration study would need consented data, learner-disjoint splits, unseen questions and comparison with a simple recent-correctness baseline.

## Classroom experiments

[The training handler](../backend/playgrounds.py) generates 240 points and exposes bounded controls. See the [dataset card](DATASET_CARD.md) for seeds. The five classifiers report accuracy on 60 held-out points. Linear regression predicts the second coordinate from the first. PCA reconstructs both coordinates from one component. Both report mean squared error. K-means reports silhouette on all 240 points. Comparing a silhouette score with classification accuracy would be misleading.

To reproduce a comparison, choose KNN, set four neighbors, hold noise at 0.15 and save the run. Change only the neighbor count. Compare predictions and test accuracy in the tracker. Repeated tuning against this fixed test split limits conclusions about generalization.

Gemini drafts content and feedback through separate provider calls. Provider responses do not fit the learner model. The [evaluation report](../EVALUATION_REPORT.md) distinguishes schema checks from live quality testing.
