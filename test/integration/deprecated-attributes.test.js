const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

describe("Erlang deprecated function attributes", () => {
  let editor;

  beforeEach(async () => {
    const pack = await lumine.packages.activatePackage(path.resolve(__dirname, "../.."));
    editor = await lumine.workspace.open();
    editor.setGrammar(pack.grammars.find((grammar) => grammar.scopeName === "source.erlang"));
  });

  afterEach(() => editor.destroy());

  async function parse(text) {
    editor.setText(text);
    assert.equal(await editor.whenGrammarSettled(), true);
    return editor.getSyntaxNodeAtBufferPosition([0, 0], (node) => !node.parent);
  }

  it("accepts function/arity and mixed tuple forms without losing numeric scopes", async () => {
    const root = await parse("-deprecated(f/1).\n-deprecated([f/0, {g, 1}, h/2]).\n");
    assert.equal(root.hasError, false);
    assert.deepEqual(
      root.descendantsOfType("deprecated_fa").map((node) => node.text),
      ["f/1", "f/0", "{g, 1}", "h/2"],
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([0, 14])
        .getScopesArray()
        .includes("constant.numeric.erlang"),
    );
  });

  it("keeps invalid slash arities and slash forms inside tuples invalid", async () => {
    assert.equal((await parse("-deprecated(f/'_').\n")).hasError, true);
    assert.equal((await parse('-deprecated({f/1, "desc"}).\n')).hasError, true);
  });

  it("updates the attribute parse after an unsaved edit", async () => {
    await parse("-deprecated({old, 1}).\n");
    const root = await parse("-deprecated(new/2).\n");
    assert.equal(root.hasError, false);
    const entry = root.descendantsOfType("deprecated_fa")[0];
    assert.equal(entry.childForFieldName("fun").text, "new");
    assert.equal(entry.childForFieldName("arity").text, "2");
  });
});
