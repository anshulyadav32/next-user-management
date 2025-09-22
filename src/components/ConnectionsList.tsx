'use client';

import { useState, useEffect } from 'react';

interface Connection {
  id: string;
  host: string;
  database: string;
  status: string;
  lastChecked: string;
  createdAt: string;
  ipAddress: string;
}

interface ConnectionsListProps {
  refreshTrigger: number;
  onSelectConnection: (connection: Connection) => void;
  selectedConnectionId?: string;
}

export default function ConnectionsList({ 
  refreshTrigger, 
  onSelectConnection, 
  selectedConnectionId 
}: ConnectionsListProps) {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [retestingId, setRetestingId] = useState<string | null>(null);

  const fetchConnections = async () => {
    try {
      const response = await fetch('/api/db/list');
      const data = await response.json();
      setConnections(data.connections || []);
    } catch (error) {
      console.error('Failed to fetch connections:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, [refreshTrigger]);

  const handleRetest = async (connectionId: string) => {
    setRetestingId(connectionId);
    // Note: We would need to modify the API to support retesting by ID
    // For now, this is a placeholder
    setTimeout(() => {
      setRetestingId(null);
      fetchConnections();
    }, 2000);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusIcon = (status: string) => {
    if (status === 'connected') {
      return (
        <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      );
    } else {
      return (
        <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
      );
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Saved Connections
        </h2>
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6" id="connections">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        Saved Connections
      </h2>
      
      {connections.length === 0 ? (
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
            <path d="M34 40h10v-4a6 6 0 00-10.712-3.714M34 40H14m20 0v-4a9.971 9.971 0 00-.712-3.714M14 40H4v-4a6 6 0 0110.713-3.714M14 40v-4c0-1.313.253-2.566.713-3.714m0 0A9.971 9.971 0 0124 24c4.004 0 7.625 2.371 9.287 6.286" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No connections</h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by adding a new PostgreSQL connection above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {connections.map((connection) => (
            <div
              key={connection.id}
              className={`border rounded-lg p-4 transition-colors cursor-pointer ${
                selectedConnectionId === connection.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => onSelectConnection(connection)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(connection.status)}
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">
                      {connection.host || 'Unknown Host'}
                    </h3>
                    <p className="text-sm text-gray-500">
                      Database: {connection.database || 'Unknown'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <div className="text-right">
                    <p className={`text-xs font-medium ${
                      connection.status === 'connected' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {connection.status === 'connected' ? '✅ Connected' : '❌ Failed'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {connection.lastChecked ? formatDate(connection.lastChecked) : 'Never tested'}
                    </p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRetest(connection.id);
                      }}
                      disabled={retestingId === connection.id}
                      className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded transition-colors disabled:opacity-50"
                    >
                      {retestingId === connection.id ? 'Testing...' : 'Re-Test'}
                    </button>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectConnection(connection);
                        document.getElementById('query')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      disabled={connection.status !== 'connected'}
                      className="px-3 py-1 text-xs bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded transition-colors"
                    >
                      Open SQL Client
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="mt-2 text-xs text-gray-500">
                IP: {connection.ipAddress} • Created: {formatDate(connection.createdAt)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}