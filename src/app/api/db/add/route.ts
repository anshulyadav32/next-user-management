import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { Client } from 'pg';
import { 
  parseConnectionString, 
  encryptConnectionString, 
  serializeEncryptedData,
  redactError 
} from '@/lib/encryption';

const prisma = new PrismaClient();

interface User {
  id: string;
  email?: string;
  name?: string;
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

    // First, test the connection to ensure it works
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

    // Only save if connection test was successful
    if (!testResult.ok) {
      return NextResponse.json({
        ok: false,
        error: `Connection test failed: ${testResult.error}`
      }, { status: 400 });
    }

    // Encrypt the connection string
    const encryptedData = encryptConnectionString(connectionString);
    const serializedEncryptedData = serializeEncryptedData(encryptedData);

    // Check if connection already exists for this user
    const existingConnection = await prisma.connection.findFirst({
      where: {
        userId: (session.user as User).id,
        host: parsedConnection.host,
        port: parsedConnection.port,
        dbname: parsedConnection.dbname,
        username: parsedConnection.username,
      },
    });

    let connection;
    if (existingConnection) {
      // Update existing connection
      connection = await prisma.connection.update({
        where: { id: existingConnection.id },
        data: {
          connectionStringEnc: serializedEncryptedData,
          clientIp,
          lastStatus: 'connected',
          lastError: null,
          lastCheckedAt: new Date(),
        },
      });
    } else {
      // Create new connection
      connection = await prisma.connection.create({
        data: {
          userId: (session.user as User).id,
          dbType: 'postgres',
          connectionStringEnc: serializedEncryptedData,
          host: parsedConnection.host,
          port: parsedConnection.port,
          dbname: parsedConnection.dbname,
          username: parsedConnection.username,
          clientIp,
          lastStatus: 'connected',
          lastCheckedAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      ok: true,
      message: 'Connection saved successfully',
      connection: {
        id: connection.id,
        host: connection.host,
        port: connection.port,
        dbname: connection.dbname,
        username: connection.username,
        lastStatus: connection.lastStatus,
        lastCheckedAt: connection.lastCheckedAt,
        createdAt: connection.createdAt,
        clientIp: connection.clientIp,
      },
    });

  } catch (error) {
    console.error('Add connection error:', error);
    return NextResponse.json({
      ok: false,
      error: 'Internal server error'
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}