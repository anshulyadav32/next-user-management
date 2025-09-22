import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { Client } from 'pg';
import { decryptConnectionString, deserializeEncryptedData, redactError } from '@/lib/encryption';

const prisma = new PrismaClient();

interface User {
  id: string;
  email?: string;
  name?: string;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: connectionId } = await params;

    if (!connectionId) {
      return NextResponse.json({ error: 'Connection ID is required' }, { status: 400 });
    }

    // Get the connection from the database
    const connection = await prisma.connection.findFirst({
      where: {
        id: connectionId,
        userId: (session.user as User).id,
      },
    });

    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
    }

    // Decrypt the connection string
    let connectionString;
    try {
      const encryptedData = deserializeEncryptedData(connection.connectionStringEnc);
      connectionString = decryptConnectionString(encryptedData);
    } catch (error) {
      return NextResponse.json({
        ok: false,
        error: 'Failed to decrypt connection string'
      }, { status: 500 });
    }

    // Test the connection
    const client = new Client({ connectionString });
    let testResult = { ok: false, error: '', version: '' };

    try {
      await client.connect();
      
      // Get PostgreSQL version
      const versionResult = await client.query('SELECT version()');
      const version = versionResult.rows[0]?.version || 'Unknown';
      
      // Simple test query
      await client.query('SELECT 1');
      
      testResult = { ok: true, error: '', version };
      
      await client.end();
    } catch (error) {
      const dbErr = error as any;
      let errorMessage = redactError(dbErr);
      
      // Provide user-friendly error messages
      if (dbErr.code === 'ENOTFOUND') {
        errorMessage = 'Host not found. Please check the hostname.';
      } else if (dbErr.code === '28P01') {
        errorMessage = 'Authentication failed. Please check username and password.';
      } else if (dbErr.code === '3D000') {
        errorMessage = 'Database does not exist.';
      } else if (dbErr.code === 'ECONNREFUSED') {
        errorMessage = 'Connection refused. Please check host and port.';
      } else if (dbErr.code === 'ETIMEDOUT') {
        errorMessage = 'Connection timeout. Please check network connectivity.';
      }
      
      testResult = { ok: false, error: errorMessage, version: '' };
      
      try {
        await client.end();
      } catch {
        // Ignore errors when closing failed connection
      }
    }

    // Update the connection status
    await prisma.connection.update({
      where: { id: connectionId },
      data: {
        lastStatus: testResult.ok ? 'connected' : 'failed',
        lastError: testResult.ok ? null : testResult.error,
        lastCheckedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: testResult.ok,
      message: testResult.ok ? 'Connection test successful' : `Connection test failed: ${testResult.error}`,
      status: testResult.ok ? 'connected' : 'failed',
      error: testResult.ok ? null : testResult.error,
      version: testResult.version,
    });

  } catch (error) {
    console.error('Retest connection error:', error);
    return NextResponse.json({
      ok: false,
      error: 'Internal server error'
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}