import { MongoClient, Db, ServerApiVersion } from 'mongodb';

let cachedClient: MongoClient | null = null;

export async function getClient(): Promise<MongoClient> {
	if (cachedClient) return cachedClient;
	const uri = process.env.MONGODB_URI || 'mongodb+srv://tridev_2416:KZ6JjanVxzPrc2Iy@textiles.2xcbf7z.mongodb.net/?retryWrites=true&w=majority&appName=textiles';
	const client = new MongoClient(uri, {
		serverApi: {
			version: ServerApiVersion.v1,
			strict: true,
			deprecationErrors: true
		}
	});
	cachedClient = client;
	return client;
}

export async function getDb(dbName?: string): Promise<Db> {
	const client = await getClient();
	await client.connect();
	return client.db(dbName || process.env.MONGODB_DB || 'textiles');
}


