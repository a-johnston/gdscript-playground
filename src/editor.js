import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorSelection, EditorState } from '@codemirror/state';
import { Decoration, EditorView, highlightActiveLineGutter, keymap, lineNumbers, MatchDecorator, ViewPlugin } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { gdscript } from './gdscript.js';

// Indent like the document's first indented line, since Godot rejects files that switch between tabs and spaces.
const detectedIndentUnit = indentUnit.compute(['doc'], ({ doc }) => {
  for (const line of doc.iterLines()) {
    const indent = line.match(/^[ \t]+(?=\S)/)?.[0];
    if (indent) return /^ {1,8}$/.test(indent) ? indent : '\t';
  }
  return '\t';
});

// Like highlightWhitespace, but only marks tabs.
const tabMatcher = new MatchDecorator({ regexp: /\t/g, decoration: Decoration.mark({ class: 'cm-highlightTab' }) });
const highlightTabs = ViewPlugin.define(view => ({
  decorations: tabMatcher.createDeco(view),
  update(update) { this.decorations = tabMatcher.updateDeco(update, this.decorations); },
}), { decorations: plugin => plugin.decorations });

const highlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--syntax-keyword)' },
  { tag: [tags.atom, tags.number], color: 'var(--syntax-literal)' },
  { tag: tags.string, color: 'var(--syntax-string)' },
  { tag: tags.comment, color: 'var(--syntax-comment)' },
  { tag: [tags.typeName, tags.meta], color: 'var(--syntax-type)' },
  { tag: tags.function(tags.variableName), color: 'var(--syntax-function)' },
]);

export function mountEditor({ parent, source, onRun }) {
  const theme = new Compartment();
  const prefersDark = matchMedia('(prefers-color-scheme: dark)');
  const view = new EditorView({
    parent,
    doc: source,
    extensions: [
      EditorView.contentAttributes.of({ 'aria-label': 'GDScript source' }),
      EditorState.tabSize.of(4), detectedIndentUnit, gdscript,
      highlightTabs,
      lineNumbers(),
      history(),
      indentOnInput(),
      syntaxHighlighting(highlightStyle),
      highlightActiveLineGutter(),
      theme.of(EditorView.darkTheme.of(prefersDark.matches)),
      keymap.of([{ key: 'Mod-Enter', run: () => { onRun(); return true; } }, ...defaultKeymap, ...historyKeymap, indentWithTab]),
    ],
  });

  prefersDark.addEventListener('change', ({ matches }) => {
    view.dispatch({ effects: theme.reconfigure(EditorView.darkTheme.of(matches)) });
  });

  return {
    get source() { return view.state.doc.toString(); },
    set source(doc) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc } });
    },
    jumpToLine(line) {
      if (line < 1 || line > view.state.doc.lines) return;
      view.dispatch({ selection: EditorSelection.cursor(view.state.doc.line(line).from), scrollIntoView: true });
      view.focus();
    },
  };
}
