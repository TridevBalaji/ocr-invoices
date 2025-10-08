import { NextRequest } from 'next/server';
import type { Document } from 'mongodb';
import { getDb } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type SchemaField = {
	path: string;
	types: string[];
	optional: boolean;
};

function inferValueType(value: unknown): string {
	if (value === null || value === undefined) return 'null';
	if (Array.isArray(value)) return 'array';
	const t = typeof value;
	if (t === 'string') return 'string';
	if (t === 'number') return Number.isInteger(value as number) ? 'int' : 'double';
	if (t === 'boolean') return 'bool';
	if (value instanceof Date) return 'date';
	if (t === 'object') return 'object';
	return 'unknown';
}

function flattenDocument(doc: Record<string, any>, prefix = ''): Record<string, unknown[]> {
	const acc: Record<string, unknown[]> = {};
	const base = (obj: any, pfx: string) => {
		Object.entries(obj || {}).forEach(([key, val]) => {
			const path = pfx ? `${pfx}.${key}` : key;
			if (Array.isArray(val)) {
				acc[path] = acc[path] || [];
				acc[path].push(val);
				val.forEach((item) => {
					if (item && typeof item === 'object' && !Array.isArray(item)) {
						base(item, `${path}[]`);
					}
				});
			} else if (val && typeof val === 'object') {
				base(val, path);
			} else {
				acc[path] = acc[path] || [];
				acc[path].push(val);
			}
		});
	};
	base(doc, prefix);
	return acc;
}

function inferSchemaFromSamples(samples: Document[]): SchemaField[] {
	const typeSets: Record<string, Set<string>> = {};
	const presence: Record<string, number> = {};
	const total = samples.length || 1;

	samples.forEach((s) => {
		const flat = flattenDocument(s as any);
		Object.entries(flat).forEach(([path, values]) => {
			typeSets[path] = typeSets[path] || new Set<string>();
			presence[path] = (presence[path] || 0) + 1;
			values.forEach((v) => typeSets[path].add(inferValueType(v)));
		});
	});

	return Object.keys(typeSets)
		.sort()
		.map((path) => ({
			path,
			types: Array.from(typeSets[path]).sort(),
			optional: presence[path] < total
		}));
}

export async function GET(req: NextRequest) {
	try {
		const { searchParams } = new URL(req.url);
		const dbName = process.env.MONGODB_DB || 'textiles';
		const collName = process.env.MONGODB_COLLECTION || 'invoices';
		const limitParam = Number(searchParams.get('limit') || '20');
		const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 100) : 20;

		const db = await getDb(dbName);
		const collection = db.collection(collName);
		const items = await collection
			.find({})
			.sort({ createdAt: -1 })
			.limit(limit)
			.toArray();

		return new Response(
			JSON.stringify({ success: true, db: dbName, collection: collName, count: items.length, items }),
			{ status: 200 }
		);
	} catch (e: any) {
		return new Response(JSON.stringify({ success: false, error: e?.message || 'Unexpected error' }), { status: 500 });
	}
}

export async function POST(req: NextRequest) {
	try {
		const payload = await req.json();
		if (!payload || typeof payload !== 'object') {
			return new Response(JSON.stringify({ success: false, error: 'Expected JSON object payload' }), { status: 400 });
		}

		const dbName = process.env.MONGODB_DB || 'textiles';
		const collName = process.env.MONGODB_COLLECTION || 'invoices';
		const db = await getDb(dbName);
		const collection = db.collection(collName);

		const doc = { ...payload, createdAt: new Date() } as Document;
		const insertResult = await collection.insertOne(doc);

		const samples = await collection
			.find({}, { projection: { _id: 0 } })
			.sort({ createdAt: -1 })
			.limit(20)
			.toArray();
		const schema = inferSchemaFromSamples(samples);

		return new Response(
			JSON.stringify({ success: true, insertedId: insertResult.insertedId, collection: collName, db: dbName, schema }),
			{ status: 200 }
		);
	} catch (e: any) {
		return new Response(JSON.stringify({ success: false, error: e?.message || 'Unexpected error' }), { status: 500 });
	}
}


