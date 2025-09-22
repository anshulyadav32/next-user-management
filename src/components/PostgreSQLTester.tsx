'use client';

import { useState } from 'react';

interface ConnectionResult {
  success: boolean;
  message: string;
  details?: {
    version?: string;
    database?: string;
    user?: string;
    timestamp?: string;
    code?: string;
    hint?: string;
  };
}

export default function PostgreSQLTester() {
  const [connectionString, setConnectionString] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ConnectionResult | null>(null);

  const testConnection = async () => {
    if (!connectionString.trim()) {
      setResult({
        success: false,
        message: 'Please enter a connection string'
      });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ connectionString }),
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({
        success: false,
        message: 'Failed to test connection',
        details: {
          code: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      testConnection();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg border">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
        PostgreSQL Connection Tester
      </h2>
      
      <div className="space-y-4">
        <div>
          <label htmlFor="connectionString" className="block text-sm font-medium text-gray-700 mb-2">
            PostgreSQL Connection String
          </label>
          <input
            id="connectionString"
            type="text"
            value={connectionString}
            onChange={(e) => setConnectionString(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="postgresql://username:password@host:port/database"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            disabled={isLoading}
          />
          <p className="text-xs text-gray-500 mt-1">
            Example: postgresql://user:pass@localhost:5432/mydb
          </p>
        </div>

        <button
          onClick={testConnection}
          disabled={isLoading || !connectionString.trim()}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Testing Connection...
            </>
          ) : (
            'Test Connection'
          )}
        </button>

        {result && (
          <div className={`p-4 rounded-lg border-l-4 ${
            result.success 
              ? 'bg-green-50 border-green-400 text-green-800' 
              : 'bg-red-50 border-red-400 text-red-800'
          }`}>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                {result.success ? (
                  <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium">
                  {result.success ? 'Connection Successful!' : 'Connection Failed'}
                </h3>
                <div className="mt-2 text-sm">
                  <p>{result.message}</p>
                  {result.details && (
                    <details className="mt-2">
                      <summary className="cursor-pointer font-medium">Details</summary>
                      <pre className="mt-1 text-xs bg-gray-100 p-2 rounded overflow-auto">
                        {typeof result.details === 'string' ? result.details : JSON.stringify(result.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 text-sm text-gray-600">
        <h3 className="font-semibold mb-2">Tips:</h3>
        <ul className="list-disc list-inside space-y-1">
          <li>Make sure your PostgreSQL server is running and accessible</li>
          <li>Check that the host, port, username, and password are correct</li>
          <li>Ensure the database exists and you have proper permissions</li>
          <li>For local connections, try: postgresql://postgres:password@localhost:5432/postgres</li>
        </ul>
      </div>
    </div>
  );
}