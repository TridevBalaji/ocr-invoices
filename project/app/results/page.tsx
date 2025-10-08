"use client";

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

export default function ResultsPage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState<boolean>(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const router = useRouter();

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const res = await fetch('/api/mongodb?limit=20', { cache: 'no-store' });
        const json = await res.json();
        if (json?.success && Array.isArray(json.items)) {
          setInvoices(json.items);
        }
      } catch {}
      setLoadingInvoices(false);
    };
    fetchInvoices();
  }, []);

  const toggleExpand = (key: string) => {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-teal-50 to-indigo-100">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 lg:-mx-8 mb-6 bg-white/70 backdrop-blur border-b">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
            <div className="text-base sm:text-lg font-semibold text-gray-800">Textiles Dashboard</div>
            <div className="flex items-center gap-2">
              <Button onClick={() => router.push('/')}>Scan Bill</Button>
            </div>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/50">

          <div>
            <h2 className="text-lg font-medium text-gray-800 mb-3">Textiles Invoices</h2>
            {loadingInvoices && (
              <p className="text-gray-600">Loading from MongoDB…</p>
            )}
            {!loadingInvoices && invoices.length === 0 && (
              <p className="text-gray-600">No invoices found yet.</p>
            )}
            {!loadingInvoices && invoices.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {invoices.map((inv, i) => {
                  const key = String(i);
                  const isOpen = !!expanded[key];
                  return (
                  <div key={key} className={`border rounded-lg p-4 bg-white/80 break-words ${isOpen ? 'sm:col-span-2' : ''}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold truncate">{inv?.invoice_number || '—'}</div>
                      <div className="text-xs text-gray-500 shrink-0">{inv?.invoice_date || '—'}</div>
                    </div>
                    <div className="mt-2 text-xs sm:text-sm text-gray-700">
                      <div><span className="text-gray-500">Buyer:</span> {inv?.buyer_name || '—'}</div>
                      <div><span className="text-gray-500">Seller:</span> {inv?.seller_name || '—'}</div>
                      <div><span className="text-gray-500">Subtotal:</span> {inv?.subtotal || '—'}</div>
                      <div><span className="text-gray-500">Tax:</span> {inv?.total_tax || '—'}</div>
                      <div><span className="text-gray-500">Total:</span> {inv?.invoice_amount || inv?.total_due_amount || '—'}</div>
                    </div>
                    {Array.isArray(inv?.line_items) && inv.line_items.length > 0 && (
                      <div className="mt-3">
                        <div className="text-xs sm:text-sm font-medium">Items</div>
                        <ul className="mt-1 space-y-1 text-xs sm:text-sm text-gray-700">
                          {inv.line_items.slice(0, 5).map((li: any, idx: number) => (
                            <li key={idx} className="flex items-center justify-between">
                              <span className="truncate">{li?.Description || 'Item'}</span>
                              <span className="text-gray-500">{li?.Quantity || '—'} × {li?.Price || '—'}</span>
                            </li>
                          ))}
                          {inv.line_items.length > 5 && (
                            <li className="text-xs text-gray-500">+{inv.line_items.length - 5} more…</li>
                          )}
                        </ul>
                      </div>
                    )}
                    <div className="mt-4 flex justify-end">
                      <Button className="w-full sm:w-auto" variant="outline" onClick={() => toggleExpand(key)}>
                        {isOpen ? 'Hide details' : 'View details'}
                      </Button>
                    </div>
                    {isOpen && (
                      <div className="mt-3 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div className="p-3 rounded-md border bg-white">
                            <div className="text-sm text-gray-500">Invoice Number</div>
                            <div className="font-medium">{inv?.invoice_number || '—'}</div>
                          </div>
                          <div className="p-3 rounded-md border bg-white">
                            <div className="text-sm text-gray-500">Invoice Date</div>
                            <div className="font-medium">{inv?.invoice_date || '—'}</div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div className="p-4 rounded-md border bg-white">
                            <div className="text-sm font-semibold mb-2">Buyer</div>
                            <div className="text-xs sm:text-sm"><span className="text-gray-500">Name:</span> {inv?.buyer_name || '—'}</div>
                            <div className="text-xs sm:text-sm"><span className="text-gray-500">VAT:</span> {inv?.buyer_vat_number || '—'}</div>
                            <div className="text-xs sm:text-sm break-words"><span className="text-gray-500">Address:</span> {inv?.buyer_address || '—'}</div>
                          </div>
                          <div className="p-4 rounded-md border bg-white">
                            <div className="text-sm font-semibold mb-2">Seller</div>
                            <div className="text-xs sm:text-sm"><span className="text-gray-500">Name:</span> {inv?.seller_name || '—'}</div>
                            <div className="text-xs sm:text-sm"><span className="text-gray-500">VAT:</span> {inv?.seller_vat_number || '—'}</div>
                            <div className="text-xs sm:text-sm"><span className="text-gray-500">Phone:</span> {inv?.seller_phone || '—'}</div>
                            <div className="text-xs sm:text-sm break-words"><span className="text-gray-500">Address:</span> {inv?.seller_address || '—'}</div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                          <div className="p-3 rounded-md border bg-white">
                            <div className="text-sm text-gray-500">Subtotal</div>
                            <div className="font-medium">{inv?.subtotal || '—'}</div>
                          </div>
                          <div className="p-3 rounded-md border bg-white">
                            <div className="text-sm text-gray-500">Tax</div>
                            <div className="font-medium">{inv?.total_tax || '—'}</div>
                          </div>
                          <div className="p-3 rounded-md border bg-white">
                            <div className="text-sm text-gray-500">Total</div>
                            <div className="font-medium">{inv?.invoice_amount || inv?.total_due_amount || '—'}</div>
                          </div>
                        </div>

                        {Array.isArray(inv?.line_items) && inv.line_items.length > 0 && (
                          <div className="rounded-md border bg-white overflow-hidden">
                            <div className="px-3 sm:px-4 py-3 text-sm font-semibold border-b">Line Items</div>
                            <div className="overflow-x-auto">
                              <table className="min-w-full text-xs sm:text-sm">
                                <thead className="bg-gray-50 text-gray-600">
                                  <tr>
                                    <th className="text-left px-3 sm:px-4 py-2 font-medium">Description</th>
                                    <th className="text-left px-3 sm:px-4 py-2 font-medium">Code</th>
                                    <th className="text-right px-3 sm:px-4 py-2 font-medium">Qty</th>
                                    <th className="text-right px-3 sm:px-4 py-2 font-medium">Price</th>
                                    <th className="text-right px-3 sm:px-4 py-2 font-medium">Amount</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {inv.line_items.map((li: any, idx: number) => (
                                    <tr key={idx} className="border-t">
                                      <td className="px-3 sm:px-4 py-2 break-words">{li?.Description || '—'}</td>
                                      <td className="px-3 sm:px-4 py-2 break-words">{li?.Product_Code || '—'}</td>
                                      <td className="px-3 sm:px-4 py-2 text-right">{li?.Quantity || '—'}</td>
                                      <td className="px-3 sm:px-4 py-2 text-right">{li?.Price || '—'}</td>
                                      <td className="px-3 sm:px-4 py-2 text-right">{li?.Line_Amount || '—'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
            </div>
          )}
                  </div>
                );})}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}


