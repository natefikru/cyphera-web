'use client';

import { useWeb3AuthConnect, useWeb3AuthDisconnect, useWeb3AuthUser } from '@web3auth/modal/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

export function Web3AuthStatus() {
  const { connect, loading: connectLoading } = useWeb3AuthConnect();
  const { disconnect, loading: disconnectLoading } = useWeb3AuthDisconnect();
  const { userInfo } = useWeb3AuthUser();
  const isLoading = connectLoading || disconnectLoading;
  const [error, setError] = useState<Error | null>(null);

  const isConnected = !!userInfo;

  useEffect(() => {
    if (error) {
      console.error('Web3Auth Action Error:', error);
    }
    if (userInfo) {
      console.log('Web3Auth UserInfo:', userInfo);
    }
  }, [error, userInfo]);

  const handleLogin = async () => {
    setError(null);
    try {
      await connect();
    } catch (e) {
      setError(e as Error);
    }
  };

  const handleLogout = async () => {
    setError(null);
    try {
      await disconnect();
    } catch (e) {
      setError(e as Error);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 animate-spin" />
            <span>Loading Web3Auth...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isConnected && userInfo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <span>Web3Auth Status</span>
            <Badge variant="default" className="bg-green-500">
              <CheckCircle className="h-3 w-3 mr-1" />
              Connected
            </Badge>
          </CardTitle>
          <CardDescription>Web3Auth authentication status</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h4 className="text-sm font-medium">User Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <div>
                <span className="font-medium">Name:</span> {userInfo.name || 'N/A'}
              </div>
              <div>
                <span className="font-medium">Email:</span> {userInfo.email || 'N/A'}
              </div>
              <div>
                <span className="font-medium">Profile:</span>{' '}
                {userInfo.profileImage ? 'Available' : 'N/A'}
              </div>
            </div>
          </div>

          <Button
            onClick={handleLogout}
            disabled={isLoading}
            variant="destructive"
            className="w-full"
          >
            {isLoading ? 'Logging out...' : 'Logout'}
          </Button>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
              Logout error: {error.message}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Shield className="h-5 w-5" />
          <span>Web3Auth Status</span>
          <Badge variant="secondary">
            <XCircle className="h-3 w-3 mr-1" />
            Disconnected
          </Badge>
        </CardTitle>
        <CardDescription>Web3Auth authentication status</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center py-4">
          <p className="text-muted-foreground mb-4">
            Not connected to Web3Auth. Please login to continue.
          </p>

          <Button onClick={handleLogin} disabled={isLoading} className="w-full">
            {isLoading ? 'Connecting...' : 'Connect with Web3Auth'}
          </Button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            Connection error: {error.message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
