import { and, asc, count, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { answers, responses, type Answer, type Response } from "@/db/schema";
import { isValidTimeZone } from "./preferences-shared";

export type ResponseRow = Response & { answers: Answer[] };
export type ResponseSort = "newest" | "oldest";
export type ResponseRange = "all" | "7" | "30" | "90";

export interface ResponseQuery {
  formId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  sort?: ResponseSort;
  range?: ResponseRange;
  timeZone?: string;
}

export interface ResponseStats {
  total: number;
  today: number;
  week: number;
  earliest: string | null;
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

export async function queryResponses(query: ResponseQuery) {
  const pageSize = Math.max(1, Math.min(100, query.pageSize ?? 20));
  const page = Math.max(1, Math.min(10_000, query.page ?? 1));
  const sort = query.sort === "oldest" ? "oldest" : "newest";
  const range = query.range ?? "all";
  const timeZone = query.timeZone && isValidTimeZone(query.timeZone) ? query.timeZone : "UTC";

  const filters = [eq(responses.formId, query.formId)];
  if (range !== "all") {
    const days = Number(range);
    filters.push(gte(responses.submittedAt, new Date(Date.now() - days * 86_400_000)));
  }
  const search = query.search?.trim();
  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    const matchingAnswers = db
      .select({ id: answers.responseId })
      .from(answers)
      .where(sql`${answers.answerValue}::text ILIKE ${pattern}`);
    filters.push(
      or(
        sql`${responses.id}::text ILIKE ${pattern}`,
        ilike(responses.respondentEmail, pattern),
        inArray(responses.id, matchingAnswers)
      )!
    );
  }
  const where = and(...filters);
  const order = sort === "oldest" ? asc(responses.submittedAt) : desc(responses.submittedAt);

  const dayStart = sql`((date_trunc('day', now() at time zone ${timeZone})) at time zone ${timeZone})`;
  const weekStart = sql`((date_trunc('day', now() at time zone ${timeZone}) - interval '6 days') at time zone ${timeZone})`;

  const [totalRow, statsRow, rows] = await Promise.all([
    db.select({ value: count() }).from(responses).where(where),
    db
      .select({
        total: sql<number>`count(*)::int`,
        today: sql<number>`count(*) filter (where ${responses.submittedAt} >= ${dayStart})::int`,
        week: sql<number>`count(*) filter (where ${responses.submittedAt} >= ${weekStart})::int`,
        earliest: sql<string | null>`min(${responses.submittedAt})::text`,
      })
      .from(responses)
      .where(eq(responses.formId, query.formId)),
    db
      .select()
      .from(responses)
      .where(where)
      .orderBy(order)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const total = Number(totalRow[0]?.value ?? 0);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, pages);
  const pageRows = safePage === page ? rows : await db
    .select()
    .from(responses)
    .where(where)
    .orderBy(order)
    .limit(pageSize)
    .offset((safePage - 1) * pageSize);
  const pageAnswers = pageRows.length
    ? await db
        .select()
        .from(answers)
        .where(inArray(answers.responseId, pageRows.map((row) => row.id)))
    : [];
  const answersByResponse = new Map<string, Answer[]>();
  for (const answer of pageAnswers) {
    const list = answersByResponse.get(answer.responseId) ?? [];
    list.push(answer);
    answersByResponse.set(answer.responseId, list);
  }

  const stats: ResponseStats = {
    total: Number(statsRow[0]?.total ?? 0),
    today: Number(statsRow[0]?.today ?? 0),
    week: Number(statsRow[0]?.week ?? 0),
    earliest: statsRow[0]?.earliest ?? null,
  };

  return {
    responses: pageRows.map((row) => ({ ...row, answers: answersByResponse.get(row.id) ?? [] })) as ResponseRow[],
    total,
    page: safePage,
    pages,
    pageSize,
    stats,
  };
}
