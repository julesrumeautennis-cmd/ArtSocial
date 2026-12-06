"""Rebuild the shared project map with Graphify and its reviewed product decisions."""
from collections import Counter
import json
from pathlib import Path
import sys

from graphify.analyze import god_nodes, suggest_questions, surprising_connections
from graphify.build import build_from_json
from graphify.cluster import cluster, score_all
from graphify.detect import detect
from graphify.export import to_html, to_json
from graphify.extract import extract
from graphify.report import generate


def main():
    root = Path(__file__).resolve().parent.parent
    output = root / "graphify-out"
    output.mkdir(exist_ok=True)
    (output / ".graphify_python").write_text(sys.executable)
    (output / ".graphify_root").write_text(str(root))
    excludes = [line.strip("/") for line in (root / ".graphifyignore").read_text().splitlines() if line.strip()]
    scan = detect(root, extra_excludes=excludes, gitignore=True)
    files = [Path(f) for group in ("code", "document") for f in scan["files"][group]]
    credits = ("public/demo/CREDITS.md", "public/dashboard/provenance.txt", "public/gallery/CREDITS.md",
               "public/gallery/light-hall/CREDITS.md", "public/gallery/salon/CREDITS.md")
    files.extend(root / f for f in credits if (root / f).exists())
    atlas = extract(files, root=root, cache_root=root, parallel=False)
    symbols = atlas["nodes"]
    file_nodes = {}
    for node in symbols:
        path = node["source_file"]
        if path not in file_nodes or node["label"] == Path(path).name:
            file_nodes[path] = node["id"]
    facts = json.loads((root / "docs/graph-facts.json").read_text())
    for node in facts["nodes"]:
        implementation = node.pop("implementation", None)
        node["_origin"] = "semantic"
        symbols.append(node)
        sources = dict.fromkeys([node["source_file"], implementation])
        for path in filter(None, sources):
            if path not in file_nodes:
                if not (root / path).is_file():
                    raise ValueError(f"Missing source for {node['label']}: {path}")
                file_nodes[path] = "file:" + path
                symbols.append({"id": file_nodes[path], "label": Path(path).name, "source_file": path, "file_type": "document"})
            atlas["edges"].append({"source": node["id"], "target": file_nodes[path], "relation": "implemented_in" if path == implementation else "documented_in",
                                   "confidence": "EXTRACTED", "_origin": "semantic", "source_file": node["source_file"]})
    atlas["edges"].extend(dict(edge, _origin="semantic") for edge in facts["edges"])
    graph = build_from_json(atlas, root=root, directed=True)
    if not graph: raise RuntimeError("Empty project graph")
    groups = cluster(graph)
    labels = {}
    for key, nodes in groups.items():
        choices = Counter(Path(graph.nodes[n].get("source_file") or "Product").stem for n in nodes)
        labels[key] = " · ".join(name.replace("_", " ") for name, _ in choices.most_common(2))
    to_json(graph, groups, str(output / "graph.json"), force=True, community_labels=labels)
    to_html(graph, groups, str(output / "graph.html"), community_labels=labels)
    report = generate(graph, groups, score_all(graph, groups), labels, god_nodes(graph), surprising_connections(graph, groups),
                      scan, {"input": 0, "output": 0}, "ArtSocial", suggested_questions=suggest_questions(graph, groups, labels))
    report += "\nLocal rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.\n"
    (output / "GRAPH_REPORT.md").write_text(report)
    print(f"{len(graph)} nodes, {graph.number_of_edges()} edges, {len(groups)} communities.")


if __name__ == "__main__":
    main()
