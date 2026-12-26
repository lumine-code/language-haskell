const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Haskell upstream parser regressions", () => {
  let editor;

  beforeEach(async (t) => {
    editor = await globalThis.grammarFixtures.open(t, "language-haskell", "source.haskell");
  });

  it("keeps type aliases available to the symbol query", async () => {
    editor.setText("type Name = String\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    const root = editor.getSyntaxNodeAtBufferPosition([0, 0], (node) => !node.parent);
    assert.equal(root.hasError, false);
    const query = await editor.getGrammar().getQuery("tagsQuery");
    assert.ok(
      query
        .captures(root)
        .filter((capture) => capture.name === "name")
        .map((capture) => capture.node.text)
        .includes("Name"),
    );
  });

  it("highlights the n-ary lambda cases keyword", async () => {
    editor.setText("f = \\cases\n  A x y -> x\n  _ _ -> 0\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([0, 6])
        .getScopesArray()
        .includes("keyword.control.conditional.haskell"),
    );
  });
});
