#!/usr/bin/env python3
import re
import sys
from pathlib import Path


def get_godot_version_label(source: Path) -> str:
    header = (source / "core/version_generated.gen.h").read_text(encoding="utf-8")
    parts = dict(re.findall(r"^#define GODOT_VERSION_(MAJOR|MINOR|PATCH) (\d+)$", header, re.MULTILINE))
    status = re.search(r'^#define GODOT_VERSION_STATUS "([^"\n]+)"$', header, re.MULTILINE)
    if len(parts) != 3 or not status:
        sys.exit("Could not read version and status from the Godot build")
    version = f"{parts['MAJOR']}.{parts['MINOR']}"
    if parts["PATCH"] != "0":
        version += f".{parts['PATCH']}"
    return f"Godot v{version} {status[1]}"


def main() -> None:
    if len(sys.argv) != 2:
        print("Usage: godot_version_label.py source", file=sys.stderr)
        sys.exit(len(set(sys.argv) & {"-h", "--help"}) == 0)
    print(get_godot_version_label(Path(sys.argv[1])))


if __name__ == "__main__":
    main()
