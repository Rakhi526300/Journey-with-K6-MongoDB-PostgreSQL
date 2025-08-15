import mongo from 'k6/x/mongo';
import { check } from 'k6';

const uri = "mongodb://username:password@host:port";
const client = new mongo.Client();
client.connect(uri);

export default function () {
  const db = client.getDatabase('your_db');
  const res = db.collection('your_collection').findOne({});
  check(res, {
    'document was found': (r) => r !== null,
  });
}
