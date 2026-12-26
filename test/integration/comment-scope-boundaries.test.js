const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

// A line-comment scope is also a promise that appending ordinary text at its
// end stays inside the comment. Closed blocks and comment-styled syntax must
// not make that promise to the editor's retained highlighting.
describe("language-haskell comment scope boundaries", () => {
  const samples = [
    ["{- note -}", "note", "comment.block.haskell"],
    ["-- note", "note", "comment.line.haskell"],
    ["-- | note", "note", "comment.line.documentation.haskell"],
    ["{-| note -}", "note", "comment.block.documentation.haskell"],
  ];
  for (const [text, token, expected, grammarScope = "source.haskell"] of samples) {
    it("classifies " + JSON.stringify(text) + " as " + expected, async (t) => {
      const editor = await globalThis.grammarFixtures.open(t, "language-haskell", grammarScope);
      editor.setText(text);
      await editor.languageMode.ready;
      await editor.languageMode.atGrammarSettlement();
      await editor.languageMode.refresh?.();
      const position = editor.getBuffer().positionForCharacterIndex(text.indexOf(token));
      const scopes = editor.scopeDescriptorForBufferPosition(position).getScopesArray();
      assert.ok(scopes.includes(expected));
      const opposite = expected.startsWith("comment.line.") ? "comment.block." : "comment.line.";
      assert.equal(
        scopes.some((scope) => scope.startsWith(opposite)),
        false,
      );
    });
  }
});
