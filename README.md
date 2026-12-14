# GDScript Playground

A static [gdscript](https://docs.godotengine.org/en/stable/tutorials/scripting/gdscript/gdscript_basics.html) shareable snippet runner. Runs entirely in the browser using a minimal godot web build without any local or server-side storage. Shared snippets use DEFLATE with a small custom gdscript dictionary to produce compact links which entirely encode the shared script. Scripts are expected to inherit from some `Node` type and use `_ready` as the snippet entrypoint.

Shared snippets have a 64k size limit to prevent zip-bombs. Infinite loops will hang the tab and require the tab to be closed and reopened. Ctrl/Cmd + S saves the current snippet as a gdscript file, Ctrl/Cmd + Enter runs the current snippet.

## Build

Requires `npm`, `scons`, `emscripten`, `python3`, `git`, `brotli`, and `gzip`, plus a godot source checkout at the `GODOT_REF` tag in [the Pages workflow](.github/workflows/pages.yml):

```sh
npm ci
tools/build_godot.sh /path/to/godot  # Only needed again when godot or min_web_build.py changes
npm run build
python3 -m http.server --directory dist
```

`tools/build_godot.sh` builds godot using the options in `min_web_build.py` and a custom suffix to avoid clobbering normal godot builds, and writes it to `build/godot/`. `npm run build` bundles the editor and assembles the site in `dist/`.

The runner pck needs to be repacked with a Godot 4.8 binary if its source is modified:

```sh
godot --headless --script tools/pack_runner.gd -- runner docs/assets/runner.pck
```

## Deploy

For GitHub Pages, set the Build and Deployment source to GitHub Actions under Settings -> Pages. The Pages workflow builds and deploys the site when `main` is pushed. It builds godot at `GODOT_REF` with Emscripten `EMSCRIPTEN_VERSION`, so updating godot only takes a change to those values. The godot build is cached, but the cache is evicted after 7 days without use, so the first push after a quiet week rebuilds it.

## License

Licensed under [Apache 2.0](LICENSE). Bundled components retain their own licenses, which the build includes in `dist/assets/`:

- Godot Engine - MIT License (`godot.LICENSE.txt`) and third-party copyright notices (`godot.COPYRIGHT.txt`).
- CodeMirror 6 and dependencies - MIT Licenses and copyright notices (`editor.LICENSES.txt`).
- fflate - MIT License (`deflate.LICENSES.txt`).
