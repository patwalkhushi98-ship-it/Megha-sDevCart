import { NextResponse, NextRequest } from 'next/server';
import dbConnect from '@/lib/db';
import Product from '@/lib/models/product';
import { requireAuth } from '@/lib/auth/utils';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const query: any = {};
    
    // Search by title or description
    const searchText = searchParams.get('search') || searchParams.get('q');
    if (searchText) {
      const searchRegex = new RegExp(searchText, 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex }
      ];
    }
    
    // Filter by shop category
    if (searchParams.has('shop_category')) {
      query.shop_category = searchParams.get('shop_category');
    }
    
    // Filter by categories
    if (searchParams.has('categories')) {
      const categories = searchParams.get('categories')?.split(',') || [];
      query.categories = { $in: categories };
    }

    // Filter by price range
    const minPriceStr = searchParams.get('minPrice');
    const maxPriceStr = searchParams.get('maxPrice');
    if (minPriceStr || maxPriceStr) {
      query.price = {};
      if (minPriceStr) {
        const minPrice = parseFloat(minPriceStr);
        if (!Number.isNaN(minPrice)) query.price.$gte = minPrice;
      }
      if (maxPriceStr) {
        const maxPrice = parseFloat(maxPriceStr);
        if (!Number.isNaN(maxPrice)) query.price.$lte = maxPrice;
      }
    }

    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    // Sorting
    let sort: any = { createdAt: -1 };
    const sortParam = searchParams.get('sort');
    if (sortParam) {
      const [field, order] = sortParam.split(':');
      if (field) {
        sort = { [field]: order === 'desc' ? -1 : 1 };
      }
    }
    // Support "sort=price&order=asc" style params used by UI
    const orderParam = searchParams.get('order');
    if (sortParam && !sortParam.includes(':') && orderParam) {
      sort = { [sortParam]: orderParam === 'desc' ? -1 : 1 };
    }

    const products = await Product.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Product.countDocuments(query);

    return NextResponse.json({
      products,
      total,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if (auth.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    await dbConnect();

    const body = await request.json();
    const product = await Product.create(body);

    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: error.message === 'Authentication required' ? 401 : 500 }
    );
  }
}
