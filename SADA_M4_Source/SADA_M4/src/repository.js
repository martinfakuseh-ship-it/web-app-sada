import { ObjectId } from 'mongodb';

export async function observations(db) {
  const collection = db.collection('observations');
  const order = { updatedAt: -1, _id: -1 };
  await collection.createIndex({ ownerId: 1, ...order }, { name: 'owner_recent' });
  const match = (ownerId, id) => ({ ownerId, _id: new ObjectId(id) });

  return {
    list: (ownerId, filters) => collection.find({ ...filters, ownerId }).sort(order).toArray(),
    get: (ownerId, id) => collection.findOne(match(ownerId, id)),
    async create(ownerId, data) {
      const now = new Date();
      const document = { ...data, ownerId, createdAt: now, updatedAt: now };
      const { insertedId } = await collection.insertOne(document);
      return { ...document, _id: insertedId };
    },
    update: (ownerId, id, fields) => collection.findOneAndUpdate(
      match(ownerId, id), { $set: { ...fields, updatedAt: new Date() } },
      { returnDocument: 'after', includeResultMetadata: false }
    ),
    async remove(ownerId, id) {
      const result = await collection.deleteOne(match(ownerId, id));
      return result.deletedCount === 1;
    }
  };
}
