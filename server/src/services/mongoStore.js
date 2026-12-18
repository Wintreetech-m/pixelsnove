import { loadStore, storeNeedsWrite, storeSnapshot } from './memoryStore.js';

const snapshotId = 'pixelsnove';

export async function initializeMongoStore(collection, bootstrapAdmin) {
  try {
    await collection.updateOne({ _id: snapshotId }, {
      $setOnInsert: { revision: 0, state: storeSnapshot() },
    }, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  while (true) {
    const { state, revision } = await collection.findOne({ _id: snapshotId });
    loadStore(state);
    bootstrapAdmin();
    if (!storeNeedsWrite() || await saveRevision(collection, revision)) return;
  }
}

async function saveRevision(collection, revision) {
  const result = await collection.updateOne({ _id: snapshotId, revision }, {
    $set: { state: storeSnapshot() },
    $inc: { revision: 1 },
  });
  return result.matchedCount === 1;
}

// Existing synchronous routes edit shared collections. Serialize their work in this
// process and check the stored revision before replying to a write.
export function mongoStoreMiddleware(collection) {
  let queue = Promise.resolve();

  return (req, res, next) => {
    queue = queue.then(async () => {
      if (res.destroyed) return;
      const { state, revision } = await collection.findOne({ _id: snapshotId });
      loadStore(state);
      if (res.destroyed) return;

      await new Promise(resolve => {
        const sendJson = res.json.bind(res);
        let committing = false;
        const finish = () => {
          if (!committing) resolve();
        };
        res.once('finish', finish);
        res.once('close', finish);
        res.json = (body) => {
          if (res.statusCode >= 400 || !storeNeedsWrite()) return sendJson(body);
          committing = true;
          saveRevision(collection, revision).then(committed => {
            if (res.destroyed) return;
            if (committed) sendJson(body);
            else sendJsonWithStatus(409, 'Another request changed the arcade data. Reload and try again.');
          }).catch(() => {
            if (!res.destroyed) sendJsonWithStatus(503, 'Could not save arcade data. Please try again.');
          }).finally(resolve);
          return res;
        };
        function sendJsonWithStatus(status, error) {
          res.status(status);
          sendJson({ error });
        }
        next();
      });
    }).catch(next);
  };
}
