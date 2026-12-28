'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { productsAPI } from '../../../../../../services/api';
import ProductForm from '../../../../../../components/ProductForm';

export default function EditProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    productsAPI.getProduct(id)
      .then((response) => setProduct(response.data))
      .catch(() => setFailed(true));
  }, [id]);

  if (failed) {
    return (
      <div className="text-center py-12">
        <p className="text-secondary-600 mb-4">This product could not be loaded</p>
        <Link href="/main/admin/products" className="btn-primary btn-md">Back to Products</Link>
      </div>
    );
  }

  if (!product) {
    return <div role="status" aria-label="Loading" className="loading-spinner w-8 h-8 mx-auto"></div>;
  }

  return <ProductForm product={product} />;
}
