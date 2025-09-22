import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface User {
  id: string;
  email?: string;
  name?: string;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const connections = await prisma.connection.findMany({
      where: {
        userId: (session.user as User)?.id,
      },
      select: {
        id: true,
        host: true,
        dbname: true,
        lastStatus: true,
        lastCheckedAt: true,
        createdAt: true,
        clientIp: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ connections });

  } catch (error) {
    console.error('List connections error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}