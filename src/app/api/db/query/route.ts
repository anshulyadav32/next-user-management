import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { Client } from 'pg';
import { decryptConnectionString, deserializeEncryptedData } from '@/lib/encryption';

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { connectionId, query } = await request.json();
    
    if (!connectionId || !query) {
      return NextResponse.json({ error: 'Connection ID and query are required' }, { status: 400 });
    }

    // Get the connection from the database
    const connection = await prisma.connection.findFirst({
      where: {
        id: connectionId,
        userId: (session.user as User)?.id,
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
        success: false,
        error: 'Failed to decrypt connection string'
      }, { status: 500 });
    }

    // Execute the query
    const client = new Client({ connectionString });
    
    try {
      await client.connect();
      
      // Basic security check - prevent dangerous operations
      const lowerQuery = query.toLowerCase().trim();
      const dangerousOperations = ['drop', 'delete', 'truncate', 'alter', 'create', 'insert', 'update'];
      const isDangerous = dangerousOperations.some(op => lowerQuery.startsWith(op));
      
      if (isDangerous) {
        return NextResponse.json({ 
          error: 'Dangerous operations are not allowed. Only SELECT queries are permitted.' 
        }, { status: 400 });
      }

      const result = await client.query(query);
      
      return NextResponse.json({
        success: true,
        rows: result.rows,
        fields: result.fields?.map((field: QueryField) => ({
          name: field.name,
          dataTypeID: field.dataTypeID,
        })) || [],
        rowCount: result.rowCount,
      });

    } catch (error) {
      const dbErr = error as DatabaseError;
      return NextResponse.json({
        success: false,
        error: dbErr.message || 'Query execution failed',
        hint: dbErr.hint,
      }, { status: 400 });
    } finally {
      try {
        await client.end();
      } catch {
        // Ignore errors when closing connection
      }
    }

  } catch (error) {
    console.error('Query execution error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}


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

interface QueryField {
  name: string;
  dataTypeID: number;
}