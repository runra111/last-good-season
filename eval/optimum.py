"""Best possible total for each case of plans.mjs, from an independent solver (HiGHS in SciPy).

It knows every library's records and plots at once, which no library in the round does.
"""
import json
from pathlib import Path

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import lil_matrix

HERE = Path(__file__).parent
PRIORITY = {"last-chance": 100, "due": 10}


def best(problem):
    items, libraries, crops = problem["items"], problem["libraries"], problem["crops"]
    cells = [(i, l, p) for i, item in enumerate(items) for l, lib in enumerate(libraries) for p, plot in enumerate(lib["plots"]) if item["species"] not in plot["refuses"]]
    if not cells:
        return 0, 0
    value = np.array([PRIORITY[items[i]["status"]] * 10 - (items[i]["owner"] != libraries[l]["key"]) for i, l, p in cells], float)
    rows = []
    for i in range(len(items)):
        rows.append(({k: 1 for k, c in enumerate(cells) if c[0] == i}, 1))
    for l, lib in enumerate(libraries):
        here = [k for k, c in enumerate(cells) if c[1] == l]
        rows.append(({k: 1 for k in here}, lib["maxGrowOuts"]))
        rows.append(({k: 1 for k in here if items[cells[k][0]]["owner"] != lib["key"]}, lib["maxGuests"]))
        for p, plot in enumerate(lib["plots"]):
            rows.append(({k: crops[items[cells[k][0]]["species"]]["area"] for k in here if cells[k][2] == p}, plot["area"]))
        for a in here:
            for b in here:
                (i, _, p), (j, _, q) = cells[a], cells[b]
                if i < j and items[i]["species"] == items[j]["species"] and lib["gaps"][p][q] < crops[items[i]["species"]]["isolation"]:
                    rows.append(({a: 1, b: 1}, 1))
    rows = [row for row in rows if row[0]]
    matrix = lil_matrix((len(rows), len(cells)))
    for r, (terms, _) in enumerate(rows):
        for k, weight in terms.items():
            matrix[r, k] = weight
    answer = milp(-value, constraints=LinearConstraint(matrix.tocsr(), -np.inf, [bound for _, bound in rows]), integrality=np.ones(len(cells)), bounds=Bounds(0, 1), options={"mip_rel_gap": 0})
    assert answer.success, answer.message
    chosen = [cells[k][0] for k in np.flatnonzero(answer.x > 0.5)]
    return round(-answer.fun), sum(items[i]["status"] == "last-chance" for i in chosen)


def main():
    file = HERE / "results/plans.json"
    data = json.loads(file.read_text(encoding="utf-8"))
    problems = json.loads((HERE.parent / "tmp/problems.json").read_text(encoding="utf-8"))
    for row, problem in zip(data["rows"], problems):
        row["optimum"], row["optimumLast"] = best(problem)
        for way in ("alone", "greedy", "noSwaps", "round"):
            assert row[way]["value"] <= row["optimum"], (row["n"], way)
    data["summary"] = []
    for size in (3, 5):
        rows = [row for row in data["rows"] if row["size"] == size]
        total = sum(row["optimum"] for row in rows)
        line = {"libraries": size, "cases": len(rows), "last_chance_varieties": sum(r["lastChance"] for r in rows), "mean_questions": round(np.mean([r["round"]["questions"] for r in rows]), 1), "max_questions": max(r["round"]["questions"] for r in rows), "stopped_at_question_limit": sum(r["round"]["stopped"] for r in rows)}
        for way in ("alone", "greedy", "noSwaps", "round"):
            line[way] = {"last_chance_saved": sum(r[way]["last"] for r in rows), "share_of_optimum": round(sum(r[way]["value"] for r in rows) / total, 4), "cases_at_optimum": sum(r[way]["value"] == r["optimum"] for r in rows)}
        line["optimum_last_chance"] = sum(r["optimumLast"] for r in rows)
        line["round_beats_greedy"] = sum(r["round"]["value"] > r["greedy"]["value"] for r in rows)
        line["greedy_beats_round"] = sum(r["round"]["value"] < r["greedy"]["value"] for r in rows)
        data["summary"].append(line)
        print(json.dumps(line, indent=1))
    file.write_text(json.dumps(data) + "\n", encoding="utf-8")


main()
