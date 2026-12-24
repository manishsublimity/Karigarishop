import Product from '../models/Product.js';
import { ApiError } from '../middleware/error.js';

/**
 * Atomically decrement stock for every line. The $elemMatch guard means the
 * update only applies if that size still has enough stock, so two buyers can
 * never oversell the last piece. On any failure, earlier lines are rolled back.
 */
export async function reserveStock(items) {
  const done = [];
  for (const item of items) {
    // eslint-disable-next-line no-await-in-loop
    const r = await Product.updateOne(
      { _id: item.product, sizes: { $elemMatch: { size: item.size, stock: { $gte: item.qty } } } },
      { $inc: { 'sizes.$.stock': -item.qty, sold: item.qty } }
    );
    if (r.modifiedCount !== 1) {
      // eslint-disable-next-line no-await-in-loop
      await releaseStock(done);
      throw new ApiError(400, `"${item.name}" (size ${item.size}) does not have enough stock`);
    }
    done.push(item);
  }
}

export async function releaseStock(items) {
  await Promise.all(
    items.map((item) =>
      Product.updateOne(
        { _id: item.product, 'sizes.size': item.size },
        { $inc: { 'sizes.$.stock': item.qty, sold: -item.qty } }
      )
    )
  );
}
