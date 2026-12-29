"""Small bounded teaching experiments. Never connect practice SQL to the app database."""
import sqlite3
from contextlib import closing
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .notebooks import notebook

router = APIRouter(prefix="/api/notebooks/{book}")


class Experiment(BaseModel):
    model: Literal["Linear regression", "Logistic regression", "K-means", "KNN", "Decision tree",
                   "Random forest", "Neural network", "PCA"]
    size: int = Field(ge=2, le=20)
    noise: float = Field(ge=0, le=0.6)


@router.post("/train")
def train(book: str, body: Experiment, owned=Depends(notebook)):
    import numpy as np
    from sklearn.cluster import KMeans
    from sklearn.datasets import make_moons
    from sklearn.decomposition import PCA
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.linear_model import LinearRegression, LogisticRegression
    from sklearn.metrics import accuracy_score, mean_squared_error, silhouette_score
    from sklearn.model_selection import train_test_split
    from sklearn.neighbors import KNeighborsClassifier
    from sklearn.neural_network import MLPClassifier
    from sklearn.tree import DecisionTreeClassifier
    from threadpoolctl import threadpool_limits

    size, mode = body.size, body.model
    x, y = make_moons(n_samples=240, random_state=12, noise=body.noise)
    features, test, labels, actual = train_test_split(x, y, test_size=.25, random_state=24)
    with threadpool_limits(limits=1):
        if mode == "Linear regression":
            train_x, test_x = features[:, :1], test[:, :1]
            model = LinearRegression().fit(train_x, features[:, 1])
            predicted = model.predict(test_x)
            return dict(metric="Test mean squared error", score=mean_squared_error(test[:, 1], predicted),
                        points=[[float(a), float(b), float(c)] for (a, b), c in zip(test, predicted)])
        if mode == "PCA":
            model = PCA(n_components=1).fit(features)
            recovered = model.inverse_transform(model.transform(test))
            return dict(metric="Test reconstruction error", score=mean_squared_error(test, recovered),
                        points=[[float(a), float(b), float(c), float(d)] for (a,b),(c,d) in zip(test, recovered)])
        if mode == "K-means":
            result = KMeans(n_clusters=size, random_state=12, n_init=5).fit_predict(x)
            return dict(metric="Silhouette score", score=silhouette_score(x, result),
                        points=np.column_stack((x, result)).tolist())
        model = {
            "Logistic regression": LogisticRegression(C=size / 10),
            "KNN": KNeighborsClassifier(n_neighbors=size),
            "Decision tree": DecisionTreeClassifier(max_depth=size, random_state=12),
            "Random forest": RandomForestClassifier(n_estimators=size, random_state=12),
            "Neural network": MLPClassifier(hidden_layer_sizes=(size,), random_state=12, solver="lbfgs", max_iter=400)
        }[mode]
        result = model.fit(features, labels).predict(test)
        return dict(metric="Test accuracy", score=accuracy_score(actual, result),
                    points=np.column_stack((test, result, actual)).tolist())


class Query(BaseModel):
    sql: str = Field(min_length=1, max_length=1200)


@router.post("/sql")
def practice_sql(book: str, body: Query, owned=Depends(notebook)):
    if not body.sql.lstrip().lower().startswith("select"):
        raise HTTPException(422, "Use a single SELECT statement on scores.")
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("CREATE TABLE scores(student TEXT, course TEXT, score INTEGER)")
        db.executemany("INSERT INTO scores VALUES(?,?,?)", [
            ("Riya", "ML", 88), ("Riya", "SQL", 72), ("Dev", "ML", 79),
            ("Dev", "SQL", 95), ("Noor", "SQL", 81), ("Noor", "ML", 93)])
        def allow(op, arg, function, *extra):
            if op == sqlite3.SQLITE_SELECT or (op == sqlite3.SQLITE_READ and arg == "scores"):
                return sqlite3.SQLITE_OK
            if op == sqlite3.SQLITE_FUNCTION and function in ("avg","sum","min","max","count","round","lower","upper"):
                return sqlite3.SQLITE_OK
            return sqlite3.SQLITE_DENY
        db.set_authorizer(allow)
        db.set_progress_handler(lambda: 1, 50000)
        db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 4096)
        db.setlimit(sqlite3.SQLITE_LIMIT_COLUMN, 20)
        try:
            plan = [row[3] for row in db.execute("EXPLAIN QUERY PLAN " + body.sql)]
            cursor = db.execute(body.sql)
            return dict(columns=[c[0] for c in cursor.description], rows=cursor.fetchmany(50), plan=plan)
        except sqlite3.Error as exc:
            raise HTTPException(422, "Check your query. " + str(exc)) from exc


class ExperimentGoal(BaseModel):
    prompt: str = Field(min_length=2,max_length=500,pattern=r"\S")


@router.post("/local-model")
def local_model(book:str, body:ExperimentGoal, owned=Depends(notebook)):
    from .launchpad.roadmap import suggest
    plan = suggest(body.prompt, [], 30)
    return dict(scene=plan.experiment.model, parameter=plan.experiment.size,
                noise=plan.experiment.noise, objective=plan.hypothesis)
