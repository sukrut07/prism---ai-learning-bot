"""Assessment content and deterministic evidence policy. Keys never leave this module."""

from sqlalchemy import select
from .db import study, books, skill_attempts

# Foundation, application, transfer. The server grades by stable item id.
BANK = {
    "Python": [
        ("What does len({1, 1, 2}) return?", ["3", "2", "1"], 1, "Sets keep distinct elements."),
        (
            "If b = a and a is a list, what does b.append(4) change?",
            ["Both names see the change", "Only b", "Neither"],
            0,
            "Assignment binds two names to one mutable object.",
        ),
        (
            "How do you avoid a list default shared across calls?",
            ["Use a global list", "Use an empty list default", "Default to None and allocate inside"],
            2,
            "Defaults are evaluated when the function is defined.",
        ),
    ],
    "DSA": [
        (
            "Which structure removes the oldest item first?",
            ["Stack", "Queue", "Heap"],
            1,
            "FIFO means first in, first out.",
        ),
        (
            "Which traversal finds the fewest hops in an unweighted graph?",
            ["DFS", "Inorder", "BFS"],
            2,
            "Breadth-first traversal processes a whole distance layer at a time.",
        ),
        (
            "With adjacency lists, how much time does a full BFS take?",
            ["O(V + E)", "O(V × E)", "O(log V)"],
            0,
            "Each vertex and edge is processed a bounded number of times.",
        ),
    ],
    "ML": [
        (
            "Which split estimates generalization after tuning?",
            ["Untouched test set", "Training set", "Training labels"],
            0,
            "Hold back the test set until model selection is complete.",
        ),
        (
            "Training error falls while validation error rises. What is likely?",
            ["Underfitting", "Overfitting", "Data compression"],
            1,
            "Fitting noise hurts unseen predictions.",
        ),
        (
            "Where should a scaler be fitted during cross-validation?",
            ["All rows", "The held-out fold", "Each training fold separately"],
            2,
            "Keep validation statistics out of training.",
        ),
    ],
    "Git": [
        (
            "Which command lists changed paths?",
            ["git tag", "git status", "git init"],
            1,
            "Status compares the working tree, index and HEAD.",
        ),
        (
            "Which command shows staged changes?",
            ["git diff --cached", "git log -1", "git branch"],
            0,
            "The index contains the next commit snapshot.",
        ),
        (
            "How can a team undo a published commit while preserving history?",
            ["Delete the branch", "Force push", "git revert"],
            2,
            "Revert records an inverse commit.",
        ),
    ],
    "SQL": [
        (
            "Which clause filters rows before grouping?",
            ["HAVING", "ORDER BY", "WHERE"],
            2,
            "WHERE runs before aggregation.",
        ),
        (
            "Which join retains every row of the left table?",
            ["INNER", "LEFT", "CROSS with an empty table"],
            1,
            "A LEFT JOIN supplies nulls when no right row matches.",
        ),
        (
            "A column contains 1, NULL and 2. What is COUNT(column)?",
            ["2", "3", "1"],
            0,
            "COUNT(expression) ignores nulls. COUNT(*) counts all rows.",
        ),
    ],
    "Design": [
        (
            "What spreads traffic among replicas?",
            ["Load balancer", "Serializer", "Schema"],
            0,
            "A load balancer chooses a healthy backend.",
        ),
        (
            "What decouples a slow worker from an HTTP request?",
            ["Bigger response", "More retries", "Job queue"],
            2,
            "A queue lets workers process jobs asynchronously.",
        ),
        (
            "How can a retry avoid charging the same order twice?",
            ["Longer timeout", "Persist an idempotency key", "Disable logs"],
            1,
            "Store a unique request key and reuse its recorded result.",
        ),
    ],
    "Aptitude": [
        (
            "A 40-minute task becomes 25% faster in throughput. How long now?",
            ["30 minutes", "32 minutes", "35 minutes"],
            1,
            "Time is inversely proportional to rate. Divide 40 by 1.25.",
        ),
        (
            "A fair coin is tossed twice. Probability of at least one head?",
            ["3/4", "1/2", "1/4"],
            0,
            "Only two tails fail the condition.",
        ),
        (
            "If A completes a job in 3 hours and B in 6, together they take…",
            ["9 hours", "4.5 hours", "2 hours"],
            2,
            "Their rates sum to half a job per hour.",
        ),
    ],
}
PREREQS = {
    "Python": [],
    "Git": [],
    "SQL": [],
    "DSA": ["Python"],
    "ML": ["Python", "SQL"],
    "Design": ["DSA", "Git"],
    "Aptitude": [],
}
ROLES = {
    "AI/ML Engineer Intern": ["Python", "SQL", "ML", "DSA", "Git", "Design"],
    "Backend Engineer": ["Git", "Python", "DSA", "SQL", "Design"],
    "Data Analyst": ["SQL", "Python", "ML", "Git"],
}
GUIDES = {
    "Python": "python",
    "DSA": "datastructures-and-algorithms",
    "ML": "machine-learning",
    "Git": "git-github",
    "SQL": "sql",
    "Design": "system-design",
}
LABS = {"Python": ["loops", "lists", "maps"], "DSA": ["stack", "queue", "bfs"]}


QUEUE_RETRY = (
    "A printer receives jobs A, B and C in order. It prints one job, then D joins the queue. Which job prints next?",
    ["D", "C", "B"],
    2,
    "A leaves first. The waiting order is now B, C, D.",
)


def assessment(state, skill, level):
    if skill == "DSA" and level == 0 and state.get("checks", {}).get(skill, {}).get("0") is False:
        return QUEUE_RETRY
    return BANK[skill][level]


def lesson_question(state, skill, level):
    q, options, _, _ = assessment(state, skill, level)
    return dict(skill=skill, level=level, question=q, options=options)


def grade(state, skill, level, choice):
    if skill not in BANK or not 0 <= level < 3 or not 0 <= choice < 3:
        raise ValueError("Invalid skill or answer")
    _, _, key, why = assessment(state, skill, level)
    if skill == "DSA" and level == 0 and choice != key:
        why = "A queue serves the oldest waiting item first. A stack serves the newest. Trace the two lines below."
    passed = choice == key
    record_attempt(state,skill,str(level),passed,"Skill DNA")
    record = state.setdefault("checks", {}).setdefault(skill, {})
    record[str(level)] = passed
    return dict(correct=passed, feedback=why)


def evidence(db, owner):
    passed = {
        r.skill
        for r in db.execute(
            select(skill_attempts.c.skill).where(
                skill_attempts.c.owner == owner, skill_attempts.c.passed == 1
            )
        )
    }
    academy = {k: set() for k in GUIDES}
    for row in db.execute(select(study.c.data).join(books).where(books.c.owner == owner)):
        state = row.data
        tag = state.get("readingTrack") or {"graphs": "DSA", "ml": "ML"}.get(
            (state.get("path") or {}).get("id")
        )
        if tag in academy and not state.get("archive"):
            academy[tag].update(k for k, v in state.get("results", {}).items() if v.get("met"))
    failed = {
        r.skill
        for r in db.execute(
            select(skill_attempts.c.skill).where(
                skill_attempts.c.owner == owner, skill_attempts.c.passed == 0
            )
        )
    }
    return passed, academy, failed - passed


def overview(state, passed=(), academy=None, pending=()):
    role = state.get("role", next(iter(ROLES)))
    nodes = {}
    for skill in BANK:
        checks = state.get("checks", {}).get(skill, {})
        labs = LABS.get(skill, [])
        solved = [s for s in labs if s in passed]
        mastered = len((academy or {}).get(skill, []))
        complete = sum(checks.values())
        score = round(
            100 * (complete + len(solved) + min(1, mastered)) / (3 + len(labs) + int(skill in GUIDES))
        )
        level = next((i for i in range(3) if not checks.get(str(i))), 2)
        nodes[skill] = dict(
            score=score,
            checks=complete,
            attempted=len(checks),
            labs=solved,
            academy=mastered,
            needs=PREREQS[skill],
            queueRetry=skill == "DSA" and checks.get("0") is False,
            url="https://roadmap.sh/" + GUIDES[skill] if skill in GUIDES else None,
            recovery=False in checks.values(),
            retry=[s for s in labs if s in pending],
            item=lesson_question(state, skill, level),
        )
    route = ROLES[role]

    def prerequisite(skill):
        for parent in PREREQS[skill]:
            if any(not state.get("checks", {}).get(parent, {}).get(str(i)) for i in (0, 1)):
                return prerequisite(parent)
        return skill

    gaps = [k for k in route if nodes[k]["recovery"]]
    target = next(
        iter(gaps),
        next((k for k in route if nodes[k]["checks"] < 3), min(route, key=lambda k: nodes[k]["score"])),
    )
    focus = prerequisite(target)
    reason = (
        f"Review {focus} before returning to {target}."
        if focus != target
        else f"Retry the missed {focus} check."
        if gaps
        else f"Strengthen {focus} with a practical exercise."
        if nodes[focus]["checks"] == 3
        else f"Try the next {focus} check for your target role."
    )
    if target == "DSA" and focus == "Python" and gaps:
        reason += " Use a Python list to compare removing the first item with removing the last."
    retries = [s for s in route if nodes[s]["retry"]]
    if not gaps and retries:
        focus = retries[0]
        reason = "Retry " + nodes[focus]["retry"][0] + " in CodeLab. Trace one input before submitting."
    if (
        not gaps
        and not retries
        and state.get("review", {}).get("defense", {}).get("score", 100) < 100
        and "Git" in route
    ):
        focus = "Git"
        reason = "Review imports and retry your Code Defense in Code Intelligence."
    return dict(
        nodes=nodes,
        role=role,
        roles=list(ROLES),
        route=route,
        focus=focus,
        reason=reason,
        score=round(sum(nodes[s]["score"] for s in route) / len(route)),
    )


# Original readings for the four pathways without a full simulation template.
READINGS = {
    "Python": [
        "Sets keep one copy of each distinct hashable value. When counting unique visitors, insert each visitor ID into a set and measure its length. A repeated visit changes the total visit count but keeps the number of distinct visitors unchanged.",
        "Two variable names can refer to the same mutable list. A shopping cart assigned to a second name will show edits through either reference. Make a shallow copy before independent edits, and remember that nested objects can still be shared.",
        "Python evaluates default arguments when a function is defined. A mutable default can carry unexpected data between calls. Use a None sentinel and create a fresh list inside the function when each caller needs independent storage.",
    ],
    "SQL": [
        "A WHERE predicate filters individual rows before grouping. To count successful payments per merchant, first filter on payment status and then group by merchant. HAVING filters the resulting groups, for example merchants with more than ten successful payments.",
        "A left join preserves rows on the left even when no right row matches. To include customers with zero orders, start with customers and left join their orders. Filtering unmatched orders in WHERE can accidentally remove these customers.",
        "COUNT of an expression counts only non-null results. After a left join, count the order identifier to measure real orders. Counting all rows includes the placeholder row for customers with no orders.",
    ],
    "Git": [
        "The working tree contains the files you edit. The index describes the next snapshot. Git status distinguishes unstaged changes from staged changes and shows untracked files.",
        "Review the index with git diff --cached before committing. Review unstaged differences with git diff. A single file can have changes in both groups when you edit it after staging.",
        "Shared history helps collaborators coordinate. Git revert adds a commit that undoes the selected change while preserving previous commits. Review the resulting changes and run the project checks before publishing.",
    ],
    "Design": [
        "A load balancer distributes requests across healthy replicas. Health checks help remove failed workers from rotation. Shared session storage helps a different replica handle a returning client.",
        "A durable queue decouples a slow background worker from the request handler. The handler can return a job identifier while a worker processes the task. Monitor queue age and retry limits to expose backlogs.",
        "Clients can retry after a timeout even when the first request succeeded. An idempotency key identifies a logical operation across retries. Store the result atomically with that key so duplicate requests return the original result.",
    ],
}


def record_attempt(state, skill, unit, correct, method, version=1):
    import time
    now = int(time.time())
    events = state.setdefault("careerHistory", [])
    prior = next((e for e in reversed(events) if e["skill"] == skill and e["unit"] == unit and e["correct"]), None)
    events.append(dict(skill=skill, unit=unit, correct=correct, method=method, version=version,
                       time=now, retained=bool(prior and now-prior["time"] >= 86400)))

# Applied checks use exact set equality. No partial credit for selecting all options.
APPLIED = {
    "Python": ("Select both ways to copy a flat list a before mutating the copy.",
               ["a.copy()", "a[:]", "b = a", "a.sort()"], {0,1}, "Slicing and copy create new lists. Assignment keeps the same reference. sort mutates in place."),
    "SQL": ("Select both changes that preserve customers without orders in a customer report.",
            ["Use customers LEFT JOIN orders","Count orders.id for each customer","Require orders.id IS NOT NULL in WHERE","Use an inner join"],{0,1},
            "LEFT JOIN retains missing matches. Counting the nullable order ID gives zero for those rows."),
    "Git": ("Which commands inspect the staging area without modifying files?",
            ["git status","git diff --cached","git reset --hard","git commit"],{0,1},"Status summarizes staged paths and cached diff shows the changes."),
    "DSA": ("Which two choices support linear-time BFS on a sparse graph?",
            ["Adjacency lists","FIFO queue with constant-time operations","Rescan the entire edge list per node","Sort the frontier after every step"],{0,1},
            "Process each discovered vertex once and iterate its outgoing edges."),
    "Design": ("Select safeguards for retries after a payment timeout.",
               ["Use an idempotency key","Atomically store the result with the key","Generate a new key per retry","Always repeat the charge"],{0,1},
               "Replaying a stored result avoids a second charge."),
    "ML": ("Which actions avoid evaluation leakage?",
           ["Fit preprocessing inside each training fold","Keep a final untouched test set","Tune using the final test score","Scale all rows before the split"],{0,1},
           "Isolate the holdout and fit transformations only on training data."),
    "Aptitude": ("A price increases by 20% and then decreases by 20%. Select all true statements.",
                 ["The final price is 96% of the original","The decrease uses a larger base","The price is unchanged","The net drop is 20%"],{0,1},
                 "Multiply by 1.2 and then 0.8 to get 0.96."),
}


def grade_applied(state,skill,selected):
    _,_,keys,feedback=APPLIED[skill]
    passed=set(selected)==keys
    record_attempt(state,skill,"applied-1",passed,"Applied scenario")
    return dict(correct=passed,feedback=feedback)
