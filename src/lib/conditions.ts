import type { AnswerValue, ConditionRule, QuestionCondition } from "@/db/schema";

export type ConditionalQuestion = {
  id: string;
  type: string;
  options: string[];
  conditional?: QuestionCondition | null;
};

function isEmpty(value: AnswerValue | undefined): boolean {
  return value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0);
}

function asText(value: AnswerValue | undefined): string {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "true" : "false";
  return value === null || value === undefined ? "" : String(value);
}

function numeric(value: AnswerValue | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  return null;
}

export function ruleMatches(rule: ConditionRule, answer: AnswerValue | undefined): boolean {
  const empty = isEmpty(answer);
  switch (rule.operator) {
    case "is_empty":
      return empty;
    case "is_not_empty":
      return !empty;
    case "equals":
      if (Array.isArray(answer)) return answer.some((item) => asText(item) === asText(rule.value));
      return asText(answer).toLowerCase() === asText(rule.value).toLowerCase();
    case "not_equals":
      if (Array.isArray(answer)) return !answer.some((item) => asText(item) === asText(rule.value));
      return asText(answer).toLowerCase() !== asText(rule.value).toLowerCase();
    case "contains":
      if (Array.isArray(answer)) return answer.some((item) => asText(item).toLowerCase().includes(asText(rule.value).toLowerCase()));
      return asText(answer).toLowerCase().includes(asText(rule.value).toLowerCase());
    case "not_contains":
      if (Array.isArray(answer)) return !answer.some((item) => asText(item).toLowerCase().includes(asText(rule.value).toLowerCase()));
      return !asText(answer).toLowerCase().includes(asText(rule.value).toLowerCase());
    case "greater_than": {
      const left = numeric(answer);
      const right = numeric(rule.value);
      return left !== null && right !== null && left > right;
    }
    case "less_than": {
      const left = numeric(answer);
      const right = numeric(rule.value);
      return left !== null && right !== null && left < right;
    }
  }
}

export function conditionMatches(
  condition: QuestionCondition | null | undefined,
  answers: Record<string, AnswerValue>,
  questionById: Map<string, ConditionalQuestion>,
  visiting: Set<string> = new Set()
): boolean {
  if (!condition || condition.rules.length === 0) return true;
  const checks = condition.rules.map((rule) => {
    const source = questionById.get(rule.questionId);
    if (!source || visiting.has(source.id)) return false;
    const visible = isQuestionVisible(source, answers, questionById, new Set([...visiting, source.id]));
    return visible && ruleMatches(rule, answers[source.id] ?? null);
  });
  return condition.logic === "all" ? checks.every(Boolean) : checks.some(Boolean);
}

export function isQuestionVisible(
  question: ConditionalQuestion,
  answers: Record<string, AnswerValue>,
  questionById: Map<string, ConditionalQuestion>,
  visiting: Set<string> = new Set()
): boolean {
  if (!question.conditional || question.conditional.rules.length === 0) return true;
  const matched = conditionMatches(question.conditional, answers, questionById, visiting);
  return question.conditional.action === "hide" ? !matched : matched;
}

export function visibleQuestions<T extends ConditionalQuestion>(
  questions: T[],
  answers: Record<string, AnswerValue>
): T[] {
  const byId = new Map(questions.map((question) => [question.id, question]));
  return questions.filter((question) => isQuestionVisible(question, answers, byId));
}

export function conditionSummary(condition: QuestionCondition, questions: { id: string; title: string }[]): string {
  const first = condition.rules[0];
  const source = questions.find((question) => question.id === first?.questionId);
  if (!first || !source) return "No rules yet";
  const label = first.operator.replaceAll("_", " ");
  return `${condition.action === "hide" ? "Hide" : "Show"} when ${source.title} ${label}${first.value !== undefined ? ` ${String(first.value)}` : ""}${condition.rules.length > 1 ? ` +${condition.rules.length - 1}` : ""}`;
}
