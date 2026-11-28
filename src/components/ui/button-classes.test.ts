import { test } from "node:test";
import assert from "node:assert/strict";
import { buttonClasses } from "./button-classes.ts";

const classes = (...args: Parameters<typeof buttonClasses>) => buttonClasses(...args).split(" ");

test("solid is a blue diagonal gradient with white text and a glow that reacts to hover and press", () => {
  const solid = classes("solid");
  for (const c of ["bg-linear-to-br", "from-primary-start", "via-primary", "to-primary-hover", "text-primary-fg", "shadow-depth-solid", "hover:shadow-depth-solid-hover", "active:shadow-depth-solid-pressed"]) {
    assert.ok(solid.includes(c), `missing ${c}`);
  }
});

test("soft is a pale blue pill with depth, raised is white with depth", () => {
  const soft = classes("soft");
  for (const c of ["bg-linear-to-b", "from-primary-soft-start", "to-primary-soft", "text-primary", "shadow-depth-soft", "active:shadow-depth-soft-pressed"]) {
    assert.ok(soft.includes(c), `soft missing ${c}`);
  }
  const raised = classes("raised");
  for (const c of ["bg-linear-to-b", "from-surface", "to-muted", "text-fg", "shadow-depth-raised", "active:shadow-depth-raised-pressed"]) {
    assert.ok(raised.includes(c), `raised missing ${c}`);
  }
});

test("ghost and danger stay flat: no gradient, no depth shadow, no press motion", () => {
  for (const variant of ["ghost", "danger"] as const) {
    const flat = classes(variant);
    assert.ok(!flat.some((c) => c.includes("bg-linear") || c.includes("shadow-depth") || c.includes("scale-")), variant);
  }
  assert.ok(classes("danger").includes("bg-danger"));
});

test("depth looks lift on hover and press in on click, but only with motion allowed and not when disabled", () => {
  for (const variant of ["solid", "soft", "raised"] as const) {
    const c = classes(variant);
    assert.ok(c.includes("motion-safe:not-disabled:hover:-translate-y-px"), `${variant} lift`);
    assert.ok(c.includes("motion-safe:not-disabled:active:scale-97"), `${variant} press`);
    assert.ok(!c.some((x) => /^(hover:-translate|active:scale)/.test(x)), `${variant} has unguarded motion`);
  }
});

test("every look is a pill with a focus ring and a disabled state", () => {
  for (const variant of ["solid", "soft", "raised", "ghost", "danger"] as const) {
    const c = classes(variant);
    for (const x of ["rounded-full", "focus-visible:ring-2", "focus-visible:ring-ring", "disabled:opacity-50", "disabled:cursor-not-allowed"]) {
      assert.ok(c.includes(x), `${variant} missing ${x}`);
    }
  }
});

test("sizes follow DESIGN.md, icon is a 44px circle", () => {
  assert.ok(classes("soft", "sm").includes("h-8"));
  assert.ok(classes("soft").includes("h-10"), "md is the default");
  assert.ok(classes("solid", "lg").includes("h-12"));
  const icon = classes("raised", "icon");
  assert.ok(icon.includes("size-11") && !icon.some((c) => c.startsWith("px-")));
});

test("the focus ring offset matches what the button sits on", () => {
  assert.ok(classes("solid").includes("focus-visible:ring-offset-bg"), "page background by default");
  const onPanel = classes("solid", "md", "surface");
  assert.ok(onPanel.includes("focus-visible:ring-offset-surface") && !onPanel.includes("focus-visible:ring-offset-bg"));
});

test("transitions use the duration token, so reduced motion zeroes them", () => {
  for (const variant of ["solid", "soft", "raised", "ghost", "danger"] as const) {
    assert.ok(!classes(variant).some((c) => /^duration-\d/.test(c)), `${variant} hard-codes a duration`);
  }
});
