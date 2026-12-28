'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { investmentsAPI } from '../services/api';

const formatCurrency = (amount) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount);

// Sells a whole investment at the product's current price
export default function SellButton({ investmentId, units, price, onSold, className = '' }) {
  const [selling, setSelling] = useState(false);

  const handleSell = async () => {
    if (!confirm(`Sell ${units} units at ${formatCurrency(price)} each for ${formatCurrency(units * price)}? This cannot be undone.`)) {
      return;
    }

    try {
      setSelling(true);
      const response = await investmentsAPI.sellInvestment(investmentId);
      toast.success(`Sold for ${formatCurrency(response.data.sellValue)}`);
      onSold();
    } catch (error) {
      // The API client has already shown the reason
      console.error('Error selling investment:', error);
    } finally {
      setSelling(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSell}
      disabled={selling}
      className={`btn-outline text-error-600 hover:bg-error-50 ${className}`}
    >
      {selling ? 'Selling...' : 'Sell'}
    </button>
  );
}
