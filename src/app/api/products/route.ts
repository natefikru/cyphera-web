import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { ProductRequest } from '@/types/api';

/**
 * POST /api/products
 * Creates a new product
 */
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = (await request.json()) as ProductRequest;
    // Ensure workspace_id is set from the session
    body.workspace_id = session.user.workspace_id || '';

    updateAPISession(session);
    const api = getAPI();
    const product = await api.products.createProduct(body);

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}

/**
 * GET /api/products
 * Gets a list of products with pagination
 */
export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined;
    const offset = searchParams.get('offset') ? Number(searchParams.get('offset')) : undefined;

    updateAPISession(session);
    const api = getAPI();
    const products = await api.products.getProducts({ limit, offset });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}
