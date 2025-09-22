'use client';

import { useState } from 'react';

interface Connection {
  id: string;
  host: string;
  database: string;
  status: string;
  lastChecked: string;
  createdAt: string;
  ipAddress: string;
}

interface SQLClientProps {
  selectedConnection: Connection | null;
}

interface QueryResult {
  success: boolean;
  rows?: Record<string, unknown>[];
  fields?: { name: string; dataTypeID: number }[];
  rowCount?: number;
  error?: string;
  hint?: string;
}

export default function SQLClient({ selectedConnection }: SQLClientProps) {
  const [query, setQuery] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<QueryResult | null>(null);

  const handleExecuteQuery = async () => {
    if (!selectedConnection || !query.trim()) return;

    setIsExecuting(true);
    setResult(null);

    try {
      const response = await fetch(`/api/db/query/${selectedConnection.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();
      setResult(data);
    } catch {
      setResult({
        success: false,
        error: 'Network error occurred while executing query',
        rowCount: 0,
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const renderTable = (rows: Record<string, unknown>[], fields: { name: string }[]) => {
    if (!rows || rows.length === 0) {
      return (
        <div className="text-center py-4 text-gray-500">
          No rows returned
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {fields.map((field, index) => (
                <th
                  key={index}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  {field.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50">
                {fields.map((field, colIndex) => (
                  <td
                    key={colIndex}
                    className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                  >
                    {row[field.name] !== null && row[field.name] !== undefined
                      ? String(row[field.name])
                      : <span className="text-gray-400 italic">NULL</span>
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6" id="query">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        PostgreSQL Client
      </h2>
      
      {!selectedConnection ? (
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No connection selected</h3>
          <p className="mt-1 text-sm text-gray-500">
            Select a connection from the list above to start running SQL queries.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <div className="flex items-center">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="ml-3">
                <p className="text-sm text-blue-800">
                  Connected to <strong>{selectedConnection.host}/{selectedConnection.database}</strong>
                </p>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="sqlQuery" className="block text-sm font-medium text-gray-700 mb-2">
              SQL Query
            </label>
            <textarea
              id="sqlQuery"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter your SQL query here..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
              rows={6}
            />
            <p className="mt-1 text-xs text-gray-500">
              Note: Only SELECT queries are allowed for security reasons.
            </p>
          </div>

          <button
            onClick={handleExecuteQuery}
            disabled={isExecuting || !query.trim()}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            {isExecuting ? 'Executing...' : 'Run Query'}
          </button>

          {result && (
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-3">Query Results</h3>
              
              {result.success ? (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-md p-3">
                    <p className="text-sm text-green-800">
                      Query executed successfully. {result.rowCount} row(s) returned.
                    </p>
                  </div>
                  
                  {result.rows && result.fields && (
                    <div className="border border-gray-200 rounded-md overflow-hidden">
                      {renderTable(result.rows, result.fields)}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="flex">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">
                        Query Failed
                      </h3>
                      <p className="mt-1 text-sm text-red-700">{result.error}</p>
                      {result.hint && (
                        <p className="mt-1 text-sm text-red-600">
                          <strong>Hint:</strong> {result.hint}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}