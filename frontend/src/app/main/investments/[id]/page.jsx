'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { investmentsAPI } from '../../../../services/api';
import SellButton from '../../../../components/SellButton';

const formatCurrency = (amount) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount);

export default function InvestmentDetailPage() {
  const { id } = useParams();
  const [investment, setInvestment] = useState(null);
  const [failed, setFailed] = useState(false);

  const loadInvestment = useCallback(() => {
    investmentsAPI.getInvestment(id)
      .then((response) => setInvestment(response.data))
      .catch(() => setFailed(true));
  }, [id]);

  useEffect(loadInvestment, [loadInvestment]);

  if (failed) {
    return (
      <div className="text-center py-12">
        <p className="text-secondary-600 mb-4">This investment could not be loaded</p>
        <Link href="/main/investments" className="btn-primary btn-md">Back to Investments</Link>
      </div>
    );
  }

  if (!investment) {
    return <div role="status" aria-label="Loading" className="loading-spinner w-8 h-8 mx-auto"></div>;
  }

  const isSold = investment.status === 'sold';
  const details = [
    ['Amount Invested', formatCurrency(investment.amount)],
    ['Units', investment.units.toFixed(4)],
    ['Purchase Price', formatCurrency(investment.purchase_price)],
    ['Market Price', formatCurrency(investment.current_product_price)],
    [isSold ? 'Sold For' : 'Current Value', formatCurrency(investment.current_value)],
    ['Gain/Loss', `${formatCurrency(investment.gain_loss)} (${investment.gain_loss_percentage.toFixed(2)}%)`],
    ['Category', investment.product_category.replace('_', ' ')],
    ['Risk Level', investment.product_risk_level],
    ['Status', investment.status],
    ['Invested On', new Date(investment.investment_date).toLocaleDateString()],
    ...(isSold ? [['Sold On', new Date(investment.sold_date).toLocaleDateString()]] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/main/investments" className="btn-outline btn-sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Link>
          <h1 className="text-2xl font-bold text-secondary-900">{investment.product_name}</h1>
        </div>
        {investment.status === 'active' && (
          <SellButton
            investmentId={investment.id}
            units={investment.units}
            price={investment.current_product_price}
            onSold={loadInvestment}
            className="btn-md"
          />
        )}
      </div>

      <div className="card">
        <div className="card-content">
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
            {details.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between">
                <dt className="text-secondary-600">{label}</dt>
                <dd className="font-semibold capitalize">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
