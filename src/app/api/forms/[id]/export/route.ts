import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { responses, answers, questions } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId } from "@/lib/api";
import { usageFor } from "@/lib/usage";
import { csvEscape, displayAnswer } from "@/lib/answers";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const form = await ownedForm(id);
    if (!form) return fail("Not found", 404);
    if (!(await usageFor(form.ownerId)).features.csvExport)
      return fail("CSV export is unavailable on your plan", 403);

    const requestedIds = new Set(
      (new URL(req.url).searchParams.get("ids") ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean)
    );
    const allResponses = await db
      .select()
      .from(responses)
      .where(eq(responses.formId, id))
      .orderBy(asc(responses.submittedAt));
    const rs = requestedIds.size
      ? allResponses.filter((response) => requestedIds.has(response.id))
      : allResponses;
    const qs = await db
      .select()
      .from(questions)
      .where(eq(questions.formId, id))
      .orderBy(asc(questions.position));
    const formAnswers = rs.length
      ? await db.select().from(answers).where(inArray(answers.responseId, rs.map((response) => response.id)))
      : [];
    const columns = [
      ...qs.map((question) => ({ id: question.id, title: question.title })),
      ...formAnswers
        .filter((answer) => answer.questionId === null)
        .reduce<{ id: string; title: string }[]>((acc, answer) => {
          const key = answer.questionSnapshot.title;
          if (!acc.some((column) => column.title === key)) acc.push({ id: key, title: key });
          return acc;
        }, []),
    ];
    const header = ["Response ID", "Submitted At", "Respondent Email", ...columns.map((column) => column.title)]
      .map(csvEscape)
      .join(",");
    const lines = rs.map((response) =>
      [
        response.id,
        response.submittedAt.toISOString(),
        response.respondentEmail ?? "",
        ...columns.map((column) => {
          const answer = formAnswers.find(
            (item) =>
              item.responseId === response.id &&
              (item.questionId === column.id ||
                (!item.questionId && item.questionSnapshot.title === column.title))
          );
          return answer ? displayAnswer(answer.answerValue) : "";
        }),
      ]
        .map(csvEscape)
        .join(",")
    );
    const csv = "\uFEFF" + [header, ...lines].join("\r\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${form.slug}-responses.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
