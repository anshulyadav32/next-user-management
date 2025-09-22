import { NextRequest, NextResponse } from 'next/server';
import { Client } from 'pg';

export async function POST(request: NextRequest) {
  try {
    const { connectionString } = await request.json();

    if (!connectionString) {
      return NextResponse.json({
        success: false,
        message: 'Connection string is required'
      }, { status: 400 });
    }

    // Validate connection string format
    if (!connectionString.startsWith('postgresql://') && !connectionString.startsWith('postgres://')) {
      return NextResponse.json({
        success: false,
        message: 'Invalid connection string format. Must start with postgresql:// or postgres://'
      }, { status: 400 });
    }

    const client = new Client({
      connectionString: connectionString,
      connectionTimeoutMillis: 5000, // 5 second timeout
    });

    try {
      // Attempt to connect
      await client.connect();
      
      // Test with a simple query
      const result = await client.query('SELECT version(), current_database(), current_user, now() as current_time');
      
      await client.end();

      return NextResponse.json({
        success: true,
        message: 'Connection successful!',
        details: {
          version: result.rows[0].version,
          database: result.rows[0].current_database,
          user: result.rows[0].current_user,
          timestamp: result.rows[0].current_time
        }
      });

    } catch (dbError: unknown) {
      // Ensure client is closed
      try {
        await client.end();
      } catch {
        // Ignore close errors
      }

      let errorMessage = 'Database connection failed';
      const errorDetails = (dbError as Error).message;

      // Provide more specific error messages
      const dbErr = dbError as { code?: string; message?: string; hint?: string };
      if (dbErr.code === 'ECONNREFUSED') {
        errorMessage = 'Connection refused - server may be down or unreachable';
      } else if (dbErr.code === 'ENOTFOUND') {
        errorMessage = 'Host not found - check the hostname';
      } else if (dbErr.code === 'ECONNRESET') {
        errorMessage = 'Connection reset - server closed the connection';
      } else if (dbErr.code === '28P01') {
        errorMessage = 'Authentication failed - check username and password';
      } else if (dbErr.code === '3D000') {
        errorMessage = 'Database does not exist';
      } else if (dbErr.code === '28000') {
        errorMessage = 'Invalid authorization specification';
      } else if (dbErr.message && dbErr.message.includes('timeout')) {
        errorMessage = 'Connection timeout - server took too long to respond';
      }

      return NextResponse.json({
        success: false,
        message: errorMessage,
        details: {
          code: dbErr.code,
          message: errorDetails,
          hint: dbErr.hint
        }
      });
    }

  } catch (error: unknown) {
    console.error('Connection test error:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      details: (error as Error).message
    }, { status: 500 });
  }
}