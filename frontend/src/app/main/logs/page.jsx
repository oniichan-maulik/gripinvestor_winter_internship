'use client';

import { useState, useEffect } from 'react';
import { logsAPI } from '../../../services/api';

const PAGE_SIZE = 20;

export default function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [errorSummary, setErrorSummary] = useState(null);
  const [filters, setFilters] = useState({ method: '', statusCode: '', page: 1 });

  useEffect(() => {
    logsAPI.getErrorSummary({ days: 7 })
      .then((response) => setErrorSummary(response.data))
      .catch((error) => console.error('Error loading error summary:', error));
  }, []);

  useEffect(() => {
    // The API rejects empty filters, so leave them out
    logsAPI.getTransactionLogs({
      page: filters.page,
      limit: PAGE_SIZE,
      method: filters.method || undefined,
      statusCode: filters.statusCode || undefined,
    })
      .then((response) => {
        setLogs(response.data.logs);
        setPagination(response.data.pagination);
      })
      .catch((error) => console.error('Error loading logs:', error));
  }, [filters]);

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  const setPage = (page) => setFilters((prev) => ({ ...prev, page }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Transaction Logs</h1>
        <p className="text-secondary-600">Requests made to the platform and how they went</p>
      </div>

      {errorSummary && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Error Summary</h3>
            <p className="card-description">
              {errorSummary.totalErrors} errors in the last {errorSummary.period}
            </p>
          </div>
          {errorSummary.totalErrors > 0 && (
            <div className="card-content grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-secondary-600">
              <div>
                <h4 className="font-medium text-secondary-900 mb-2">By status code</h4>
                <ul className="space-y-1">
                  {errorSummary.frequencyStats.map((stat) => (
                    <li key={stat.status_code}>
                      {stat.status_code}: {stat.count} across {stat.unique_endpoints} endpoints
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-secondary-900 mb-2">Suggested fixes</h4>
                <ul className="list-disc list-inside space-y-1">
                  {[errorSummary.summary.fixes].flat().map((fix, index) => (
                    <li key={index}>{typeof fix === 'string' ? fix : JSON.stringify(fix)}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <div className="card-content">
          <div className="flex flex-wrap gap-4 mb-4">
            <select
              aria-label="Filter by method"
              value={filters.method}
              onChange={(e) => setFilter('method', e.target.value)}
              className="input w-40"
            >
              <option value="">All Methods</option>
              {['GET', 'POST', 'PUT', 'DELETE'].map((method) => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
            <select
              aria-label="Filter by status code"
              value={filters.statusCode}
              onChange={(e) => setFilter('statusCode', e.target.value)}
              className="input w-40"
            >
              <option value="">All Statuses</option>
              {[200, 201, 304, 400, 401, 403, 404, 429, 500].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>User</th>
                  <th>Method</th>
                  <th>Endpoint</th>
                  <th>Status</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                    <td>{log.email || 'anonymous'}</td>
                    <td>{log.method}</td>
                    <td className="break-all">{log.endpoint}</td>
                    <td>
                      <span className={`badge ${log.status_code >= 400 ? 'badge-error' : 'badge-success'}`}>
                        {log.status_code}
                      </span>
                    </td>
                    <td>{log.response_time_ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pagination && logs.length === 0 && (
              <p className="text-center py-8 text-secondary-600">No matching requests</p>
            )}
          </div>

          {pagination?.totalPages > 1 && (
            <div className="flex items-center justify-center space-x-4 mt-4">
              <button onClick={() => setPage(filters.page - 1)} disabled={!pagination.hasPrev} className="btn-outline btn-sm">
                Previous
              </button>
              <span className="text-sm text-secondary-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button onClick={() => setPage(filters.page + 1)} disabled={!pagination.hasNext} className="btn-outline btn-sm">
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
