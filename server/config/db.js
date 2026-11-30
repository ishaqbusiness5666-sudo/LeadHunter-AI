import mongoose from 'mongoose';

const connectWithUri = async (uri, label) => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000,
    maxPoolSize: 10,
  });
  console.log(`${label}: ${mongoose.connection.host}`);
};

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  // Treat any leftover <placeholder> as "not configured" so dev falls back safely.
  const missingUri = !uri || uri.includes('<') || uri.includes('>');
  const preferMemory = process.env.USE_MEMORY_DB === 'true' || missingUri;

  if (preferMemory && process.env.NODE_ENV !== 'production') {
    if (missingUri) {
      console.warn(
        'MONGO_URI is missing or still contains a <placeholder>; starting temporary in-memory MongoDB. Data will NOT persist.'
      );
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    const memoryUri = mongod.getUri('leadhunter');
    await connectWithUri(memoryUri, 'MongoDB connected (in-memory dev database)');
    console.log('In-memory MongoDB is temporary: data resets when the API stops.');
    return;
  }

  if (missingUri) {
    throw new Error(
      'MONGO_URI is not configured. Add your MongoDB Atlas connection string to server/.env'
    );
  }

  await connectWithUri(uri, 'MongoDB connected');
};

export default mongoose;
