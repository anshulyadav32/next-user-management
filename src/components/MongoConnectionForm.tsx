'use client';

import { useState } from 'react';

interface MongoConnectionFormProps {
  onConnectionTested: () => void;
}

interface TestResponse {
  success: boolean;
  status: string;
  error?: string;
  connection?: {
    id: string;
    host: string;
    database: string;
    status: string;
    lastChecked: string;
    createdAt: string;
    ipAddress: string;
  };
}

export default function MongoConnectionForm({ onConnectionTested }: MongoConnectionFormProps) {
  const [connectionString, setConnectionString] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TestResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/mongo/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          connectionString,
          ipAddress: 'web-client' // Default value for web client
        }),
      });

      const data = await response.json();
      setResult(data);
      
      if (data.success) {
        onConnectionTested();
        setConnectionString('');
      }
    } catch {
      setResult({
        success: false,
        status: 'failed',
        error: 'Network error occurred'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        Add New MongoDB Connection
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="mongoConnectionString" className="block text-sm font-medium text-gray-700 mb-2">
            MongoDB Connection String
          </label>
          <textarea
            id="mongoConnectionString"
            value={connectionString}
            onChange={(e) => setConnectionString(e.target.value)}
            placeholder="mongodb://username:password@hostname:port/database"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none"
            rows={3}
            required
          />
          <p className="mt-1 text-xs text-gray-500">
            Example: mongodb://user:pass@localhost:27017/mydb or mongodb+srv://user:pass@cluster.mongodb.net/mydb
          </p>
        </div>

        <button
          type="submit"
          disabled={isLoading || !connectionString.trim()}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-md transition-colors"
        >
          {isLoading ? 'Testing Connection...' : 'Test & Save Connection'}
        </button>
      </form>

      {result && (
        <div className={`mt-4 p-4 rounded-md ${
          result.success 
            ? 'bg-green-50 border border-green-200' 
            : 'bg-red-50 border border-red-200'
        }`}>
          <div className="flex items-center">
            <div className={`flex-shrink-0 ${
              result.success ? 'text-green-400' : 'text-red-400'
            }`}>
              {result.success ? (
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <div className="ml-3">
              <h3 className={`text-sm font-medium ${
                result.success ? 'text-green-800' : 'text-red-800'
              }`}>
                {result.success ? 'Connection Successful!' : 'Connection Failed'}
              </h3>
              {result.error && (
                <p className="mt-1 text-sm text-red-700">{result.error}</p>
              )}
              {result.success && result.connection && (
                <p className="mt-1 text-sm text-green-700">
                  Connected to {result.connection.host}/{result.connection.database}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}