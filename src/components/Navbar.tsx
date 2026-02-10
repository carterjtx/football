'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { useState } from 'react';

export default function Navbar() {
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="bg-gray-900 border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-xl font-bold text-white flex items-center gap-2">
              <span className="text-2xl">🏈</span>
              <span className="bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
                Mock Season League
              </span>
            </Link>
            {session && (
              <div className="hidden md:flex items-center gap-2 ml-6">
                <Link href="/dashboard" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition">
                  Dashboard
                </Link>
                <Link href="/seasons/create" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition">
                  New Season
                </Link>
                <Link href="/join" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition">
                  Join Season
                </Link>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {session ? (
              <>
                <Link href="/notifications" className="text-gray-300 hover:text-white relative">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                </Link>
                <Link href="/profile" className="text-gray-300 hover:text-white text-sm font-medium">
                  {session.user?.name || 'Profile'}
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="text-gray-400 hover:text-white text-sm transition"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link href="/auth/signin" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition">
                  Sign In
                </Link>
                <Link href="/auth/signup" className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium transition">
                  Sign Up
                </Link>
              </div>
            )}
            <button
              className="md:hidden text-gray-400 hover:text-white"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
          </div>
        </div>
        {menuOpen && session && (
          <div className="md:hidden pb-3 space-y-1">
            <Link href="/dashboard" className="block text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Dashboard</Link>
            <Link href="/seasons/create" className="block text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">New Season</Link>
            <Link href="/join" className="block text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Join Season</Link>
            <Link href="/profile" className="block text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Profile</Link>
          </div>
        )}
      </div>
    </nav>
  );
}
