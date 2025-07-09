'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Users, Shield, Zap, CreditCard, Globe } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Shield className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Cyphera</h1>
            </div>
            <nav className="hidden md:flex space-x-6">
              <a href="#features" className="text-gray-600 hover:text-blue-600 transition-colors">
                Features
              </a>
              <a href="#about" className="text-gray-600 hover:text-blue-600 transition-colors">
                About
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Web3 Subscription Platform
          </h2>
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
            Empower your business with crypto payments and provide seamless Web3 experiences for your customers.
          </p>
          
          {/* Sign In Options */}
          <div className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto">
            {/* Merchant Sign In */}
            <Card className="border-2 border-blue-200 hover:border-blue-300 transition-all duration-200 hover:shadow-lg">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-blue-600" />
                </div>
                <CardTitle className="text-2xl text-gray-900">For Merchants</CardTitle>
                <CardDescription className="text-gray-600">
                  Create and manage subscription products, accept crypto payments, and grow your business
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm text-gray-600 space-y-2">
                  <div className="flex items-center">
                    <Zap className="h-4 w-4 mr-2 text-blue-600" />
                    Create subscription products
                  </div>
                  <div className="flex items-center">
                    <CreditCard className="h-4 w-4 mr-2 text-blue-600" />
                    Accept crypto payments
                  </div>
                  <div className="flex items-center">
                    <Globe className="h-4 w-4 mr-2 text-blue-600" />
                    Manage customer base
                  </div>
                </div>
                <Link href="/merchants/signin" className="w-full">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                    Sign In as Merchant
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Customer Sign In */}
            <Card className="border-2 border-purple-200 hover:border-purple-300 transition-all duration-200 hover:shadow-lg">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
                <CardTitle className="text-2xl text-gray-900">For Customers</CardTitle>
                <CardDescription className="text-gray-600">
                  Subscribe to products, manage your wallet, and track your subscriptions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm text-gray-600 space-y-2">
                  <div className="flex items-center">
                    <Shield className="h-4 w-4 mr-2 text-purple-600" />
                    Secure Web3 wallet
                  </div>
                  <div className="flex items-center">
                    <CreditCard className="h-4 w-4 mr-2 text-purple-600" />
                    Manage subscriptions
                  </div>
                  <div className="flex items-center">
                    <Globe className="h-4 w-4 mr-2 text-purple-600" />
                    Easy crypto payments
                  </div>
                </div>
                <Link href="/customers/signin" className="w-full">
                  <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                    Sign In as Customer
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h3 className="text-3xl font-bold text-gray-900 mb-4">Why Choose Cyphera?</h3>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Built for the future of commerce with Web3 technology at its core
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="border-0 shadow-lg">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Shield className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle>Secure & Decentralized</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-center">
                Built on blockchain technology with smart contracts for secure, transparent transactions
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Zap className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>Fast & Efficient</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-center">
                Lightning-fast transactions with minimal fees using modern blockchain networks
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Globe className="h-6 w-6 text-purple-600" />
              </div>
              <CardTitle>Global Reach</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-center">
                Accept payments from anywhere in the world without traditional banking limitations
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Shield className="h-6 w-6 text-blue-400" />
            <span className="text-xl font-bold">Cyphera</span>
          </div>
          <p className="text-gray-400">
            © 2024 Cyphera. All rights reserved. Built with Web3 technology.
          </p>
        </div>
      </footer>
    </div>
  );
}
