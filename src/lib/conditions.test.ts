import { describe, expect, it } from "vitest";
import { isQuestionVisible, visibleQuestions, type ConditionalQuestion } from "./conditions";
import type { QuestionCondition } from "@/db/schema";

const question = (id: string, conditional: QuestionCondition | null = null): ConditionalQuestion => ({
  id,
  type: "short_text",
  options: [],
  conditional,
});

describe("conditional visibility", () => {
  it("shows a question when its equals rule matches", () => {
    const source = question("source");
    const target = question("target", { action: "show", logic: "all", rules: [{ questionId: "source", operator: "equals", value: "Yes" }] });
    const questions = [source, target];
    const byId = new Map(questions.map((item) => [item.id, item]));
    expect(isQuestionVisible(target, { source: "Yes" }, byId)).toBe(true);
    expect(isQuestionVisible(target, { source: "No" }, byId)).toBe(false);
  });

  it("supports any and all rule matching", () => {
    const target = question("target", {
      action: "show",
      logic: "any",
      rules: [
        { questionId: "a", operator: "equals", value: "1" },
        { questionId: "b", operator: "equals", value: "2" },
      ],
    });
    const byId = new Map([question("a"), question("b"), target].map((item) => [item.id, item]));
    expect(isQuestionVisible(target, { a: "1", b: "x" }, byId)).toBe(true);
    expect(isQuestionVisible(target, { a: "x", b: "x" }, byId)).toBe(false);
  });

  it("inverts visibility for hide rules", () => {
    const target = question("target", { action: "hide", logic: "all", rules: [{ questionId: "source", operator: "is_not_empty" }] });
    const byId = new Map([question("source"), target].map((item) => [item.id, item]));
    expect(isQuestionVisible(target, { source: "answer" }, byId)).toBe(false);
    expect(isQuestionVisible(target, { source: "" }, byId)).toBe(true);
  });

  it("treats answers on hidden source questions as unavailable", () => {
    const hidden = question("hidden", { action: "show", logic: "all", rules: [{ questionId: "gate", operator: "equals", value: "open" }] });
    const target = question("target", { action: "show", logic: "all", rules: [{ questionId: "hidden", operator: "equals", value: "yes" }] });
    expect(visibleQuestions([question("gate"), hidden, target], { gate: "closed", hidden: "yes" }).map((item) => item.id)).toEqual(["gate"]);
  });

  it("matches numeric comparisons", () => {
    const target = question("target", { action: "show", logic: "all", rules: [{ questionId: "score", operator: "greater_than", value: 3 }] });
    const byId = new Map([question("score"), target].map((item) => [item.id, item]));
    expect(isQuestionVisible(target, { score: 4 }, byId)).toBe(true);
    expect(isQuestionVisible(target, { score: 2 }, byId)).toBe(false);
  });
});
