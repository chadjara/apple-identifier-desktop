"""Rebuild offline compatibility from dated local sources. See docs/compatibility.md."""

import collections
import datetime
import hashlib
import html
import json
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parents[1]
src = pathlib.Path(sys.argv[1])
date = datetime.date.fromisoformat(sys.argv[2]).isoformat()
records = json.loads((root / "data/catalog.json").read_text())["records"]
devices = {}
for d in json.loads((src / "device.json").read_text()):
    key = hashlib.sha256(d["key"].encode()).hexdigest()[:16]
    assert key not in devices
    devices[key] = d


def clean(s):
    return " ".join(html.unescape(re.sub("<[^>]+>", " ", s)).split())


def table(article):
    for row in re.findall("<tr.*?</tr>", (src / f"{article}.html").read_text(), re.S):
        cells = [clean(x) for x in re.findall("<td.*?</td>", row, re.S)]
        if cells:
            yield cells


pairings = {row[0]: row[1:] for row in table(118490) if len(row) == 4}
upgrade = clean((src / "108926.html").read_text())
if (
    "Updating to watchOS 27 requires iPhone 11 or later, or iPhone SE (2nd generation) or later, with iOS 27"
    not in upgrade
):
    raise ValueError("Review Apple Watch upgrade requirements")
security = {}
for row in table(100100):
    if len(row) != 3 or "no published CVE" in row[0]:
        continue
    for os, v in re.findall(
        r"\b(iOS|iPadOS|watchOS|macOS|tvOS|visionOS|HomeView Software) (?:[A-Za-z]+ )*(\d+(?:\.\d+)+)",
        row[0],
    ):
        security[os, v] = row[-1]

firmware = clean((src / "106340.html").read_text()).split(
    "Latest AirPods firmware versions"
)[-1]
pods = dict(
    re.findall(r"(AirPods[^:]{0,65}): ([A-Z0-9.]+)", firmware.split("Learn how")[0])
)
systems = {
    "Mac OS",
    "Mac OS X",
    "OS X",
    "macOS",
    "iPhone Software",
    "iPhone OS",
    "iOS",
    "iPadOS",
    "watchOS",
    "visionOS",
    "HomePod Software",
    "audioOS",
    "tvOS",
    "Apple TV Software",
    "HomeView Software",
}
releases = collections.defaultdict(list)
for row in json.loads((src / "ios.json").read_text()):
    os, v, day = row["osStr"], row["version"], row.get("released") or ""
    if os not in systems or any(
        row.get(k) for k in ["beta", "rc", "internal", "sdk", "simulator", "withdrawn"]
    ):
        continue
    if (
        not re.fullmatch(r"\d+(?:\.\d+)*", v)
        or not re.fullmatch(r"\d{4}-\d\d-\d\d", day)
        or day > date
    ):
        continue
    if os == "iOS" and int(v.split(".")[0]) < 4:
        os = "iPhone OS"
    for key in row["deviceMap"]:
        releases[key].append((os, v, day, key in row["preinstalled"]))


def watch(name):
    label = name.split(" (")[0].removeprefix("Apple Watch ")
    if label == "Series 4":
        label += " (GPS + Cellular)" if "Cellular" in name else " (GPS)"
    if label == "SE":
        label = "SE 2" if "2nd" in name else "SE (1st generation)"
    if label == "Apple Watch":
        label = "Apple Watch (1st generation)"
    return pairings[label]


def airpods(name):
    label = name.split(" (")[0]
    if "generation" in name:
        label += " " + name.split(", ")[-1][0]
    if label == "AirPods Pro 2":
        assert (
            pods[label + " with MagSafe Charging Case (USB-C)"]
            == pods[label + " with MagSafe Charging Case (Lightning)"]
        )
        label += " with MagSafe Charging Case (USB-C)"
    if label.startswith("AirPods Max") and label != "AirPods Max 2":
        label = "AirPods Max 1 (" + ("USB-C" if "USB-C" in name else "Lightning") + ")"
    return pods[label]


def numeric(v):
    return tuple(map(int, v.split(".")))


def describe(r):
    name = r["name"]
    if (
        r["internal"]
        or not r["released"]
        or r["released"] > date
        or re.search(
            "Unreleased|Unknown Model|Store Display|Transition Kit|Prototype", name
        )
    ):
        return
    if (
        r["type"] == "AirPods"
        and name.startswith("AirPods")
        and "Charging Case" not in name.replace("with Wireless Charging Case", "")
    ):
        return {"firmware": airpods(name)}
    # The catalog uses the first 16 hex digits of SHA-256 of the AppleDB key.
    # Shared model numbers and identical names can span incompatible revisions.
    device = devices.get(r["id"])
    if not device or device["name"] != name:
        return
    key = device["key"]
    builds = releases[key]
    if not builds:
        return
    series = {}
    versions = collections.defaultdict(set)
    security_updates = []
    for os, v, day, pre in sorted(builds, key=lambda b: (b[2], numeric(b[1]))):
        label = "HomePod Software" if os == "audioOS" else os
        major = (
            ".".join(v.split(".")[:2])
            if v.startswith("10.") and "Mac" in r["family"]
            else v.split(".")[0]
        )
        versions[label].add(v)
        series.setdefault(label, set()).add(major)
        if (os, v) in security and security[os, v].endswith(day[:4]):
            security_updates.append((day, os + " " + v, security[os, v]))
    info = {"systems": {k: sorted(v, key=numeric) for k, v in series.items()}}
    info["versions"] = {
        k: " ".join(sorted(v, key=numeric)) for k, v in versions.items()
    }
    for field, items, fn in [
        ("original", [b for b in builds if b[3]], min),
        ("latest", builds, max),
    ]:
        if items:
            os, v, *_ = fn(items, key=lambda b: (numeric(b[1]), b[2]))
            info[field] = ("HomePod Software" if os == "audioOS" else os) + " " + v
    if security_updates:
        _, release, stamp = max(security_updates)
        info["security"] = release + " · " + stamp
    if r["family"] == "Watch":
        phone, ios, versions = watch(name)
        info["pairing"] = phone + " · " + ios
        if "27" in series["watchOS"]:
            info["upgrade"] = (
                "watchOS 27 requires iOS 27 on iPhone 11 or later, or iPhone SE (2nd generation) or later."
            )
    return info


out = {}
names = collections.Counter(r["name"] for r in records)
for r in records:
    data = describe(r)
    if data:
        if names[r["name"]] > 1 and "systems" in data:
            data["revision"] = devices[r["id"]]["key"]
        out[r["id"]] = data
if len(out) < 610 or not security or not pairings or not pods:
    raise ValueError("Source coverage dropped. Check schema changes before publishing.")
print(collections.Counter(r["family"] for r in records if r["id"] in out))
(root / "data/compatibility.json").write_text(
    json.dumps({"checked": date, "devices": out}, ensure_ascii=False, indent=2) + "\n"
)
