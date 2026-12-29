import { ObjectId } from 'mongodb';

export async function observations(db) {
  const collection = db.collection('observations');
  const order = { updatedAt: -1, _id: -1 };
  await collection.createIndex(order, { name: 'recent_first' });
  const match = id => ({ _id: new ObjectId(id) });

  return {
    list: filters => collection.find(filters).sort(order).toArray(),
    get: id => collection.findOne(match(id)),
    async create(data) {
      const now = new Date();
      const document = { ...data, createdAt: now, updatedAt: now };
      const { insertedId } = await collection.insertOne(document);
      return { ...document, _id: insertedId };
    },
    update: (id, fields) => collection.findOneAndUpdate(
      match(id), { $set: { ...fields, updatedAt: new Date() } },
      { returnDocument: 'after', includeResultMetadata: false }
    ),
    async remove(id) {
      const result = await collection.deleteOne(match(id));
      return result.deletedCount === 1;
    }
  };
}
