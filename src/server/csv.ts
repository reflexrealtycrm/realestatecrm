import { csvFileName, toCsv } from "@/lib/csv";

export const wantsCsv = (request: Request) => new URL(request.url).searchParams.get("format") === "csv";

export function csvResponse(prefix: string, headers: string[], rows: unknown[][]) {
  return new Response(toCsv(headers, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${csvFileName(prefix)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
