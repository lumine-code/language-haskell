const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("language-haskell editing defaults", () => {
  let editor;
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-source");
    await lumine.packages.activatePackage("language-haskell");
    await lumine.packages.activatePackage("bracket-matcher");

    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.haskell"));
    editor.setText("foldl' combine initial values");
    await editor.whenGrammarSettled();
  });
  afterEach(() => editor?.destroy());

  it("uses the correct comment operation in source.haskell", async () => {
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.haskell"));
    editor.setText("foldl' combine initial values");
    await editor.whenGrammarSettled();
    await editor.toggleLineCommentsForBufferRows(0, editor.getLastBufferRow());
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(0), "-- foldl' combine initial values");
    await editor.toggleLineCommentsForBufferRows(0, editor.getLastBufferRow());
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), "foldl' combine initial values");
  });

  it("provides real block delimiters to snippet and comment consumers", async () => {
    const delimiters = await editor.getCommentDelimitersForBufferPosition([0, 0]);
    assert.deepEqual(delimiters.block, ["{-", "-}"]);
    assert.equal(delimiters.line, "--");
  });

  it("selects a complete language identifier without including adjacent syntax", () => {
    const index = editor.getText().indexOf("foldl'");
    editor.setCursorBufferPosition(editor.getBuffer().positionForCharacterIndex(index + 2));
    editor.selectWordsContainingCursors();
    assert.equal(editor.getSelectedText(), "foldl'");
  });
  it("keeps explicit user word-boundary overrides", () => {
    const options = { scopeSelector: ".source.haskell" };
    try {
      lumine.config.set("editor.nonWordCharacters", "'", options);
      const index = editor.getText().indexOf("foldl'");
      editor.setCursorBufferPosition(editor.getBuffer().positionForCharacterIndex(index + 2));
      editor.selectWordsContainingCursors();
      assert.notEqual(editor.getSelectedText(), "foldl'");
    } finally {
      lumine.config.unset("editor.nonWordCharacters", options);
    }
  });

  it("does not add a closing apostrophe while typing a promoted constructor", async () => {
    editor.setText("");
    await editor.whenGrammarSettled();
    for (const character of "'Just") await editor.insertText(character);
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), "'Just");
    editor.setText("type Result = 'Just Bool");
    await editor.whenGrammarSettled();
    assert.equal(
      editor.getSyntaxNodeAtBufferPosition([0, 15], (node) => node.type === "promoted")?.text,
      "'Just",
    );
    editor.setText("type Values = ");
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([0, Infinity]);
    for (const character of "'[Int, Bool]") await editor.insertText(character);
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), "type Values = '[Int, Bool]");
  });

  it("keeps a manually typed character literal valid", async () => {
    editor.setText("value = ");
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([0, Infinity]);
    for (const character of "'x'") await editor.insertText(character);
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), "value = 'x'");
    assert.equal(
      editor.getSyntaxNodeAtBufferPosition([0, 9], (node) => node.type === "char")?.text,
      "'x'",
    );
  });
});
