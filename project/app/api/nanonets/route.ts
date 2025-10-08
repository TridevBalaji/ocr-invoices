// Keep only ONE implementation set
import { NextRequest } from 'next/server';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type LineItem = { Description?: string; Quantity?: string; Price?: string; Line_Amount?: string; Product_Code?: string };

export async function GET() {
  return new Response(JSON.stringify({ ok: true, message: 'POST { image: dataUrl } to /api/nanonets' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();
    if (!image || typeof image !== 'string') {
      return new Response(JSON.stringify({ success: false, error: 'Missing image' }), { status: 400 });
    }

    const apiKey = process.env.NANONETS_API_KEY;
    const modelId = process.env.NANONETS_MODEL_ID;
    if (!apiKey || !modelId) {
      return new Response(JSON.stringify({ success: false, error: 'Set NANONETS_API_KEY and NANONETS_MODEL_ID' }), { status: 500 });
    }

    const blob = await fetch(image).then(r => r.blob());
    const formData = new FormData();
    formData.append('file', blob, 'document.jpg');

    const endpoint = `https://app.nanonets.com/api/v2/OCR/Model/${modelId}/LabelFile/`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(apiKey + ':').toString('base64') },
      body: formData
    });

    if (!resp.ok) {
      const text = await resp.text();
      return new Response(JSON.stringify({ success: false, error: text || 'Nanonets error' }), { status: 502 });
    }

    const nn = await resp.json();
    const prediction = nn?.result?.[0]?.prediction || [];

    const data: Record<string, any> = {
      buyer_name: null,
      buyer_address: null,
      buyer_vat_number: null,
      invoice_amount: null,
      invoice_date: null,
      invoice_number: null,
      seller_address: null,
      seller_name: null,
      seller_phone: null,
      seller_vat_number: null,
      subtax_amount: null,
      subtax_percentage: null,
      subtotal: null,
      total_due_amount: null,
      total_tax: null,
      line_items: [] as LineItem[]
    };

    prediction.forEach((item: any) => {
      const label = item?.label;
      const text = item?.ocr_text ?? item?.text ?? '';

      if (label in data) {
        data[label] = text;
      } else if (label === 'table') {
        const rows: { [key: number]: LineItem } = {};
        (item?.cells || []).forEach((cell: any) => {
          const row = cell?.row as number | undefined;
          const col = (cell?.label || '').toLowerCase();
          const t = cell?.text ?? '';
          if (row == null) return;
          if (!rows[row]) rows[row] = {};
          if (col.includes('description') || col.includes('product name')) rows[row].Description = t;
          else if (col.includes('line_amount') || col.includes('amount') || col.includes('total')) rows[row].Line_Amount = t;
          else if (col.includes('price') || col.includes('rate')) rows[row].Price = t;
          else if (col.includes('qty') || col.includes('quantity')) rows[row].Quantity = t;
          else if (col.includes('product_code') || col.includes('code')) rows[row].Product_Code = t;
        });
        Object.keys(rows).sort((a,b)=>Number(a)-Number(b)).forEach(r => (data.line_items as LineItem[]).push(rows[Number(r)]));
      }
    });

    // persist to MongoDB
    try {
      const dbModule = await import('@/lib/mongodb');
      const db = await dbModule.getDb(process.env.MONGODB_DB || 'textiles');
      const collection = db.collection(process.env.MONGODB_COLLECTION || 'invoices');
      await collection.insertOne({ ...data, createdAt: new Date(), source: 'nanonets' });
    } catch (persistErr: any) {
      // non-fatal: return OCR even if DB write fails
    }

    return new Response(JSON.stringify({ success: true, data }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ success: false, error: e?.message || 'Unexpected error' }), { status: 500 });
  }
}

// Removed duplicate Edge variant implementation

