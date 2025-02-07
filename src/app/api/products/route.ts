import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';

/**
 * POST /api/products
 * Creates a new product in the current workspace
 */
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const data = await request.json();
    updateAPISession(session);
    const api = getAPI();
    const product = await api.products.createProduct(data);

    return NextResponse.json(product);
  } catch (error) {
    console.error('Failed to create product:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

/**
 * GET /api/products
 * Returns a list of products for the current workspace
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    const products = await api.products.getProducts();

    return NextResponse.json(products);
  } catch (error) {
    console.error('Failed to fetch products:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
