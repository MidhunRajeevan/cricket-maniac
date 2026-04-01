import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function Layout({ children, title }) {
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Fixed Left Sidebar */}
      <Sidebar />

      {/* Right Column */}
      <div className="flex-1 ml-64 flex flex-col min-h-screen overflow-hidden">
        {/* Top Header */}
        <Header title={title} />

        {/* Main Content */}
        <main className="flex-1 overflow-auto bg-gray-50 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
export default Layout;
