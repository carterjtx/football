import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;

  const events = await prisma.timelineEvent.findMany({
    where: { seasonId },
    orderBy: [{ week: 'desc' }, { createdAt: 'desc' }],
  });

  return NextResponse.json(events);
}
