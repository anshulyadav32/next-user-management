import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { Client } from 'pg';
import { parseConnectionString, redactError } from '@/lib/encryption';

const prisma = new PrismaClient();

interface User {
  id: string;
  email?: string;
  name?: string;
}

interface DatabaseError {
  code?: string;
  message?: string;
  hint?: string;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { connectionString } = await request.json();
    
    if (!connectionString) {
      return NextResponse.json({ error: 'Connection string is required' }, { status: 400 });
    }

    // Parse connection string to extract components
    let parsedConnection;
    try {
      parsedConnection = parseConnectionString(connectionString);
    } catch (error) {
      return NextResponse.json({ 
        ok: false, 
        error: 'Invalid connection string format' 
      }, { status: 400 });
    }

    // Get client IP from request headers
    const clientIp = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown';

    // Test the connection with latency measurement
    const client = new Client({ connectionString });
    const startTime = Date.now();
    let version = '';
    let latency = 0;
    let testResult = { ok: false, error: '' };

    try {
      await client.connect();
      
      // Get PostgreSQL version
      const versionResult = await client.query('SELECT version()');
      version = versionResult.rows[0]?.version || 'Unknown';
      
      // Simple test query
      await client.query('SELECT 1');
      
      latency = Date.now() - startTime;
      testResult = { ok: true, error: '' };
      
      await client.end();
    } catch (error) {
      const dbErr = error as DatabaseError;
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
      
      testResult = { ok: false, error: errorMessage };
      
      try {
        await client.end();
      } catch {
        // Ignore errors when closing failed connection
      }
    }

    // Return test result in Phase 1 format
    if (testResult.ok) {
      return NextResponse.json({
        ok: true,
        version: version.split(' ')[0] + ' ' + version.split(' ')[1], // e.g., "PostgreSQL 16.1"
        latency: `${latency}ms`,
        host: parsedConnection.host,
        port: parsedConnection.port,
        dbname: parsedConnection.dbname,
        username: parsedConnection.username
      });
    } else {
      return NextResponse.json({
        ok: false,
        error: testResult.error
      });
    }

  } catch (error) {
    console.error('Connection test error:', error);
    return NextResponse.json({
      ok: false,
      error: 'Internal server error'
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}