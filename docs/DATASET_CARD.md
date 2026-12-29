# Data sources and reproducibility

| Source | Origin and use | Important limit |
| --- | --- | --- |
| [Graph Algorithms](../backend/templates/graphs.json) and [Machine Learning Fundamentals](../backend/templates/ml.json) | Authored lessons, exercises and references loaded by the Academy | Two subjects cannot represent all university curricula. |
| [Graph practice](../backend/practice.py) | Three independent integer weights from 1 through 15. The direct path competes with the sum of two edges. | The correct answer is deterministic for the given weights. New exercises vary. |
| [ML playground](../backend/playgrounds.py) | scikit-learn generates 240 two-moons points using seed 12. The split uses seed 24, with 180 training and 60 test rows. | Noise changes the points. Clustering uses the full sample. These are synthetic patterns. |
| [Application tests](../backend/tests/test_workspace.py) | Temporary accounts, small files, generated tasks and simulated provider responses | Fixtures exercise software contracts and cannot estimate real classroom outcomes. |
| [Export example](../evidence/sample_outputs/graph-algorithms.pptx) | Eight slides exported from the bundled Graph Algorithms sample in temporary SQLite | The file demonstrates one layout. Different export runs may have different metadata. |

## Personal data and external sources

A learner may import documents, add notes and record attempts. A shared notebook exposes eligible materials to members. Vault attachments and private progress have different access rules. See [security boundaries](../SECURITY.md). PRISM has no background training pipeline for student records.

Dataset discovery returns public listing metadata. Repository search lists paths and can import selected source text. Neither mechanism establishes permission to reuse a dataset or codebase. Record the original URL, version, license and any processing decisions before using external material in research.
