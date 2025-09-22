'use client';

import { useState } from 'react';
import { useUser } from '@stackframe/stack';
import ConnectionForm from '@/components/ConnectionForm';
import ConnectionsList from '@/components/ConnectionsList';
import SQLClient from '@/components/SQLClient';
import MongoConnectionForm from '@/components/MongoConnectionForm';
import MongoClient from '@/components/MongoClient';
import Navbar from '@/components/Navbar';

interface Connection {
  id: string;
  host: string;
  database: string;
  status: string;
  lastChecked: string;
  createdAt: string;
  ipAddress: string;
}

export default function Home() {
  const user = useUser();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedConnection, setSelectedConnection] = useState<Connection | null>(null);
  const [activeTab, setActiveTab] = useState<'postgresql' | 'mongodb'>('postgresql');

  const handleConnectionTested = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleSelectConnection = (connection: Connection) => {
    setSelectedConnection(connection);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-md w-full space-y-8 p-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">SQL WebClient</h1>
            <p className="text-gray-600 mb-8">
              PostgreSQL Database Management & Testing Tool
            </p>
            <p className="text-sm text-gray-500 mb-8">
              Please sign in to access your database connections and manage your PostgreSQL databases.
            </p>
            <div className="space-y-4">
              <a
                href="/handler/sign-in"
                className="w-full inline-flex justify-center items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                Sign In
              </a>
              <a
                href="/handler/sign-up"
                className="w-full inline-flex justify-center items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                Sign Up
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Database Manager</h1>
        <p className="mt-2 text-gray-600">
          Manage your PostgreSQL and MongoDB connections and run queries with ease.
        </p>
        
        {/* Database Type Tabs */}
        <div className="mt-6 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('postgresql')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'postgresql'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              PostgreSQL
            </button>
            <button
              onClick={() => setActiveTab('mongodb')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'mongodb'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              MongoDB
            </button>
          </nav>
        </div>
      </div>

      <div className="space-y-8">
        {activeTab === 'postgresql' ? (
          <>
            {/* PostgreSQL Connection Form */}
            <ConnectionForm onConnectionTested={handleConnectionTested} />

            {/* Saved PostgreSQL Connections */}
            <ConnectionsList 
              refreshTrigger={refreshTrigger}
              onSelectConnection={handleSelectConnection}
              selectedConnectionId={selectedConnection?.id}
            />

            {/* SQL Client */}
            <SQLClient selectedConnection={selectedConnection} />
          </>
        ) : (
          <>
            {/* MongoDB Connection Form */}
            <MongoConnectionForm onConnectionTested={handleConnectionTested} />

            {/* MongoDB Client */}
            <MongoClient />
          </>
        )}
        </div>
      </div>
    </div>
  );
}
