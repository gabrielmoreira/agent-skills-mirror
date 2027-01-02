"""Plan paired reviews and resolve responses against the private trial order."""

import hashlib
import json
import random

_VERSION = 1
_SOURCES = ("a", "b")
_CHOICES = ("left", "right", "tie", "skip")
_RESULT_CHOICES = (*_SOURCES, "tie", "skip")


def _trials(pairs, *, arranged=False):
    label = "Trials" if arranged else "Pairs"
    if not isinstance(pairs, list) or not pairs:
        raise ValueError(f"{label} must be a nonempty list")
    allowed = {"id", "a", "b", "question", "expected"}
    if arranged:
        allowed.add("left")
    trials = []
    ids = set()
    for index, pair in enumerate(pairs, 1):
        where = f"{label} entry {index}"
        if not isinstance(pair, dict) or pair.keys() - allowed:
            raise ValueError(f"{where} must be an object with recognized fields")
        for field in ("id", "a", "b"):
            value = pair.get(field)
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f"{where} requires a nonempty {field!r} string")
        if pair["id"] in ids:
            raise ValueError(f"Duplicate pair ID {pair['id']!r}")
        ids.add(pair["id"])
        if pair["a"] == pair["b"]:
            raise ValueError(f"{where} requires distinct source labels")
        question = pair.get("question", None if arranged else "")
        if not isinstance(question, str):
            raise ValueError(f"{where} question must be a string")
        if "expected" in pair and pair["expected"] not in _SOURCES:
            raise ValueError(f"{where} expected choice must be 'a' or 'b'")
        if arranged and pair.get("left") not in _SOURCES:
            raise ValueError(f"{where} left source must be 'a' or 'b'")
        trials.append({**pair, "question": question})
    return trials


def _check_fingerprints(trials, fingerprints):
    sources = {trial[side] for trial in trials for side in _SOURCES}
    if not isinstance(fingerprints, dict) or fingerprints.keys() != sources:
        raise ValueError("Fingerprints must be an object with exactly the trial source labels")
    if any(not isinstance(value, str) or not value.strip() for value in fingerprints.values()):
        raise ValueError("Fingerprint values must be nonempty strings")


def _token(trials, fingerprints):
    data = {"version": _VERSION, "trials": trials}
    if fingerprints is not None:
        data["fingerprints"] = fingerprints
    content = json.dumps(data, sort_keys=True, separators=(",", ":"))
    return hashlib.blake2s(content.encode("ascii"), digest_size=8).hexdigest()


def _check_version(data, label):
    if not isinstance(data, dict):
        raise ValueError(f"{label} must be an object")
    version = data.get("version")
    if type(version) is not int or version != _VERSION:
        raise ValueError(f"{label} version must be {_VERSION}")


def _key_trials(key):
    _check_version(key, "Key")
    trials = _trials(key.get("trials"), arranged=True)
    fingerprints = key.get("fingerprints")
    if "fingerprints" in key:
        _check_fingerprints(trials, fingerprints)
    if key.get("token") != _token(trials, fingerprints):
        raise ValueError("Key token does not match its contents")
    return trials


def plan(pairs: list[dict], *, seed: int, fingerprints: dict[str, str] | None = None) -> dict:
    """Shuffle and balance the trials, with optional content IDs for all sources."""
    if type(seed) is not int:
        raise ValueError("Seed must be an integer")
    trials = _trials(pairs)
    if fingerprints is not None:
        _check_fingerprints(trials, fingerprints)
        fingerprints = dict(fingerprints)
    rng = random.Random(seed)
    left = list(_SOURCES) * (len(trials) // 2)
    if len(trials) % 2:
        left.append(rng.choice(_SOURCES))
    rng.shuffle(trials)
    rng.shuffle(left)
    for trial, source in zip(trials, left):
        trial["left"] = source
    key = {"version": _VERSION, "token": _token(trials, fingerprints), "trials": trials}
    if fingerprints is not None:
        key["fingerprints"] = fingerprints
    return key


def public(key: dict) -> dict:
    """Return the ballot's public token and questions in presentation order."""
    trials = _key_trials(key)
    return {
        "version": _VERSION,
        "token": key["token"],
        "questions": [trial["question"] for trial in trials],
    }


def tally(key: dict, response: dict) -> dict:
    """Restore source choices and notes in trial order and count completed answers."""
    trials = _key_trials(key)
    return _tally(trials, key["token"], response)


def _tally(trials, token, response):
    _check_version(response, "Response")
    if response.get("token") != token:
        raise ValueError("Response token does not match the key")
    answers = response.get("answers")
    if not isinstance(answers, list) or len(answers) != len(trials):
        raise ValueError(f"Response must contain exactly {len(trials)} answers")

    counts = dict.fromkeys(_RESULT_CHOICES, 0)
    catch = {"correct": 0, "total": 0}
    results = []
    for index, (trial, answer) in enumerate(zip(trials, answers), 1):
        if not isinstance(answer, dict) or answer.keys() - {"choice", "note"}:
            raise ValueError(f"Answer {index} must be an object with choice and optional note")
        choice = answer.get("choice")
        if choice not in _CHOICES:
            raise ValueError(f"Answer {index} choice must be 'left', 'right', 'tie' or 'skip'")
        note = answer.get("note", "")
        if not isinstance(note, str):
            raise ValueError(f"Answer {index} note must be a string")
        if choice == "left":
            choice = trial["left"]
        elif choice == "right":
            choice = "b" if trial["left"] == "a" else "a"
        result = {"id": trial["id"], "choice": choice, "source": trial.get(choice), "note": note}
        if "expected" in trial:
            result["correct"] = choice == trial["expected"]
            catch["correct"] += result["correct"]
            catch["total"] += 1
        else:
            counts[choice] += 1
        results.append(result)
    return {
        "version": _VERSION,
        "token": token,
        "results": results,
        "counts": counts,
        "catch": catch,
    }


def aggregate(key: dict, responses: list[dict]) -> dict:
    """Combine counts and keep verbatim feedback in trial and response order."""
    trials = _key_trials(key)
    if not isinstance(responses, list) or not responses:
        raise ValueError("Responses must be a nonempty list")

    token = key["token"]
    counts = dict.fromkeys(_RESULT_CHOICES, 0)
    catch = {"correct": 0, "total": 0}
    by_id = {}
    for trial in trials:
        row = {field: value for field, value in trial.items() if field != "left"}
        row["counts"] = dict.fromkeys(_RESULT_CHOICES, 0)
        row["notes"] = []
        by_id[trial["id"]] = row

    for response in responses:
        report = _tally(trials, token, response)
        for choice, count in report["counts"].items():
            counts[choice] += count
        catch["correct"] += report["catch"]["correct"]
        catch["total"] += report["catch"]["total"]
        for answer in report["results"]:
            row = by_id[answer["id"]]
            choice = answer["choice"]
            row["counts"][choice] += 1
            if answer["note"]:
                row["notes"].append({"choice": choice, "source": answer["source"], "note": answer["note"]})

    return {
        "version": _VERSION,
        "token": token,
        "responses": len(responses),
        "counts": counts,
        "catch": catch,
        "trials": list(by_id.values()),
    }


def _pairs_by_id(key):
    return {
        trial["id"]: {field: value for field, value in trial.items() if field != "left"}
        for trial in key["trials"]
    }


def agreement(key: dict, first: dict, second: dict, *, second_key: dict | None = None) -> dict:
    """Compare decisive choices on non-catch trials in the first key's presentation order."""
    first_report = tally(key, first)
    second_key = key if second_key is None else second_key
    second_report = tally(second_key, second)
    if second_key is not key and _pairs_by_id(key) != _pairs_by_id(second_key):
        raise ValueError("Keys must describe identical pairs by ID")
    different_token = first_report["token"] != second_report["token"]
    if different_token:
        first_fingerprints = key.get("fingerprints")
        second_fingerprints = second_key.get("fingerprints")
        if first_fingerprints is None or second_fingerprints is None:
            raise ValueError("Keys with different tokens must both include source fingerprints")
        if first_fingerprints != second_fingerprints:
            raise ValueError("Key source fingerprints do not match")

    second_by_id = {answer["id"]: answer for answer in second_report["results"]}
    compared = 0
    differ = []
    unresolved = []
    for first_answer in first_report["results"]:
        if "correct" in first_answer:
            continue
        trial_id = first_answer["id"]
        first_choice = first_answer["choice"]
        second_choice = second_by_id[trial_id]["choice"]
        if first_choice not in _SOURCES or second_choice not in _SOURCES:
            unresolved.append(trial_id)
            continue
        compared += 1
        if first_choice != second_choice:
            differ.append(trial_id)

    report = {
        "version": first_report["version"],
        "token": first_report["token"],
        "matches": compared - len(differ),
        "compared": compared,
        "differ": differ,
        "unresolved": unresolved,
        "catch": {"first": first_report["catch"], "second": second_report["catch"]},
    }
    if different_token:
        report["second_token"] = second_report["token"]
    return report
