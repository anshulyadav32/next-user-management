'use client';

import { useState } from 'react';

interface MongoConnection {
  id: string;
  host: string;
  database: string;
  status: string;
  lastChecked: string;
  createdAt: string;
  ipAddress: string;
}

interface MongoClientProps {
  selectedConnection: MongoConnection | null;
}

interface QueryResult {
  success: boolean;
  documents?: Record<string, unknown>[];
  count?: number;
  error?: string;
  hint?: string;
}

export default function MongoClient({ selectedConnection }: MongoClientProps) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState('');
  const [collections, setCollections] = useState<string[]>([]);
  const [operation, setOperation] = useState<'find' | 'aggregate' | 'count'>('find');

  const handleExecuteQuery = async () => {
    if (!selectedConnection || !selectedCollection.trim()) {
      setResult({
        success: false,
        error: 'Please select a connection and collection first.'
      });
      return;
    }

    setIsExecuting(true);
    setResult(null);

    try {
      let queryObject;
      try {
        queryObject = query.trim() ? JSON.parse(query) : {};
      } catch (parseError) {
        setResult({
          success: false,
          error: 'Invalid JSON query format. Please check your syntax.',
          hint: 'Example: {"name": "John"} or {} for all documents'
        });
        setIsExecuting(false);
        return;
      }

      const response = await fetch('/api/mongo/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          connectionId: selectedConnection.id,
          collection: selectedCollection,
          operation,
          query: queryObject
        }),
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({
        success: false,
        error: 'Network error occurred while executing query.'
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const handleLoadCollections = async () => {
    if (!selectedConnection) return;

    try {
      const response = await fetch('/api/mongo/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          connectionId: selectedConnection.id
        }),
      });

      const data = await response.json();
      if (data.success) {
        setCollections(data.collections || []);
      }
    } catch (error) {
      console.error('Failed to load collections:', error);
    }
  };

  const renderDocuments = (documents: Record<string, unknown>[]) => {
    if (!documents || documents.length === 0) {
      return (
        <div className="text-center py-4 text-gray-500">
          No documents found
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {documents.map((doc, index) => (
          <div key={index} className="bg-gray-50 border border-gray-200 rounded-md p-4">
            <div className="text-xs text-gray-500 mb-2">Document {index + 1}</div>
            <pre className="text-sm text-gray-900 whitespace-pre-wrap overflow-x-auto">
              {JSON.stringify(doc, null, 2)}
            </pre>
          </div>
        ))}
      </div>
    );
  };

  const getPlaceholderText = () => {
    switch (operation) {
      case 'find':
        return '{"name": "John"} or {} for all documents';
      case 'aggregate':
        return '[{"$match": {"status": "active"}}, {"$group": {"_id": "$category", "count": {"$sum": 1}}}]';
      case 'count':
        return '{"status": "active"} or {} to count all';
      default:
        return '{}';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6" id="mongo-query">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        MongoDB Client
      </h2>

      {!selectedConnection ? (
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
            <path d="M34 40h10v-4a6 6 0 00-10.712-3.714M34 40H14m20 0v-4a9.971 9.971 0 00-.712-3.714M14 40H4v-4a6 6 0 0110.713-3.714M14 40v-4c0-1.313.253-2.566.713-3.714m0 0A9.971 9.971 0 0124 24c4.004 0 7.625 2.371 9.287 6.286" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No Connection Selected</h3>
          <p className="mt-1 text-sm text-gray-500">
            Select a MongoDB connection from the list above to start running queries.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-md p-3">
            <div className="flex items-center">
              <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="ml-3">
                <p className="text-sm text-green-800">
                  Connected to <strong>{selectedConnection.host}/{selectedConnection.database}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="collection" className="block text-sm font-medium text-gray-700 mb-2">
                Collection
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  id="collection"
                  value={selectedCollection}
                  onChange={(e) => setSelectedCollection(e.target.value)}
                  placeholder="Enter collection name"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
                <button
                  onClick={handleLoadCollections}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Load Collections
                </button>
              </div>
              {collections.length > 0 && (
                <select
                  value={selectedCollection}
                  onChange={(e) => setSelectedCollection(e.target.value)}
                  className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option value="">Select a collection</option>
                  {collections.map((collection) => (
                    <option key={collection} value={collection}>
                      {collection}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label htmlFor="operation" className="block text-sm font-medium text-gray-700 mb-2">
                Operation
              </label>
              <select
                id="operation"
                value={operation}
                onChange={(e) => setOperation(e.target.value as 'find' | 'aggregate' | 'count')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="find">Find Documents</option>
                <option value="aggregate">Aggregate Pipeline</option>
                <option value="count">Count Documents</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="mongoQuery" className="block text-sm font-medium text-gray-700 mb-2">
              Query ({operation === 'aggregate' ? 'Pipeline Array' : 'Filter Object'})
            </label>
            <textarea
              id="mongoQuery"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={getPlaceholderText()}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 font-mono text-sm"
              rows={operation === 'aggregate' ? 8 : 4}
            />
            <p className="mt-1 text-xs text-gray-500">
              Enter a valid JSON {operation === 'aggregate' ? 'array for aggregation pipeline' : 'object for query filter'}. Leave empty for no filter.
            </p>
          </div>

          <button
            onClick={handleExecuteQuery}
            disabled={isExecuting || !selectedCollection.trim()}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            {isExecuting ? 'Executing...' : `Run ${operation.charAt(0).toUpperCase() + operation.slice(1)}`}
          </button>

          {result && (
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-3">Query Results</h3>
              
              {result.success ? (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-md p-3">
                    <p className="text-sm text-green-800">
                      Query executed successfully. 
                      {operation === 'count' 
                        ? ` Count: ${result.count}` 
                        : ` ${result.documents?.length || 0} document(s) returned.`
                      }
                    </p>
                  </div>
                  
                  {operation === 'count' ? (
                    <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-gray-900">{result.count}</div>
                        <div className="text-sm text-gray-500">documents found</div>
                      </div>
                    </div>
                  ) : result.documents && (
                    <div className="border border-gray-200 rounded-md overflow-hidden">
                      <div className="max-h-96 overflow-y-auto p-4">
                        {renderDocuments(result.documents)}
                      </div>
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