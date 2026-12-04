import { getServerServices } from "@/server/auth.mjs";

function handle(request: Request) {
  if (!process.env.DATABASE_URL) return new Response(null, { status: 404 });
  return getServerServices().auth.handler(request);
}

export { handle as GET, handle as POST };
