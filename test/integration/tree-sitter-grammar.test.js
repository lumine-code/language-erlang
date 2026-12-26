const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

// Asserts the scopes the grammar actually produces, using the fixture beside
// this file. `runGrammarTests` reads `<- scope` and `^ scope` assertions out of
// the fixture's own comments, so the fixture is the readable spec.
//
// A fixture whose assertions never run still reports green, so break one
// expected scope and confirm this fails before trusting it.

describe("Erlang Tree-sitter grammar", () => {
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-erlang");
  });

  it("tokenizes the fixture", async () => {
    await runGrammarTests(path.join(__dirname, "../../spec/fixtures", "sample.erl"), /%/);
  });

  it("parses parenthesized casts with expression operands", async () => {
    const editor = await lumine.workspace.open();
    editor.setText("casts(Acc) -> {(#{} :: map()), (setelement(1, Acc, ok) :> tuple())}.\n");
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.erlang"));
    await editor.languageMode.ready;

    const root = editor.languageMode.tree.rootNode;
    assert.equal(root.hasError, false);
    assert.deepEqual(
      root.descendantsOfType("cast_type").map((node) => node.text),
      [":: map()", ":> tuple()"],
    );
  });
});
