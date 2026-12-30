import { handle } from '../../../lib/game.js';

export async function POST(request, { params }) {
  const { action } = await params;
  const { status, body } = await handle(action, await request.text());
  return Response.json(body, { status });
}
