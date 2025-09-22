import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { getUser } from '@stackframe/stack';

export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { connectionString, ipAddress } = await request.json();

    if (!connectionString) {
      return NextResponse.json({ 
        success: false, 
        error: 'Connection string is required' 
      }, { status: 400 });
    }

    // Test the MongoDB connection
    const client = new MongoClient(connectionString);
    
    try {
      // Connect to MongoDB
      await client.connect();
      
      // Test the connection by pinging the database
      const adminDb = client.db().admin();
      await adminDb.ping();
      
      // Get database info
      const db = client.db();
      const dbName = db.databaseName;
      
      // Parse connection string to get host info
      const url = new URL(connectionString.replace('mongodb://', 'http://').replace('mongodb+srv://', 'https://'));
      const host = url.hostname;
      
      // Close the connection
      await client.close();

      // Here you would typically save the connection to your database
      // For now, we'll return a mock response
      const connection = {
        id: `mongo_${Date.now()}`,
        host: host,
        database: dbName,
        status: 'connected',
        lastChecked: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        ipAddress: ipAddress || 'unknown'
      };

      return NextResponse.json({
        success: true,
        status: 'connected',
        connection
      });

    } catch (connectionError) {
      await client.close().catch(() => {});
      
      let errorMessage = 'Failed to connect to MongoDB';
      if (connectionError instanceof Error) {
        errorMessage = connectionError.message;
      }

      return NextResponse.json({
        success: false,
        status: 'failed',
        error: errorMessage
      });
    }

  } catch (error) {
    console.error('MongoDB test error:', error);
    return NextResponse.json({
      success: false,
      status: 'error',
      error: 'Internal server error'
    }, { status: 500 });
  }
}