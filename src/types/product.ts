export interface Product {
  id: string;
  name: string;
  description?: string;
  price: string; // Price in wei as a string
  network: string;
  interval?: string;
  interval_count?: number;
  paymentOptions?: PaymentOption[];
  // Add any other product properties needed
}

export interface PaymentOption {
  id: string;
  network: {
    id: string;
    name: string;
    chainId: number;
  };
  token: {
    id: string;
    address: string;
    symbol: string;
    name: string;
    image_url: string;
  };
  price: number;
  currency: string;
  interval?: string;
  interval_count?: number;
} 