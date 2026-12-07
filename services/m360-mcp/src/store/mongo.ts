import { MongoClient, type Collection, type Db, type Document } from 'mongodb';
import type { MsgDoc } from '../domain/messages.js';
import type { GatewayEventCount, TopicStats } from '../domain/report.js';
import type { Principal, PropertyDef } from '../registry.js';
import { escapeRegex, nativeOutRegex, topicPrefix, type PropertyRef } from '../topic.js';
import { C_SET } from '../mysensors.js';
import type { DataSource, SeriesPoint, SeriesQuery } from './datasource.js';

export interface MongoOptions {
  uri: string;
  /** Banco do mqtt-logger (padrão "iot"). */
  dbName?: string;
  /** Coleção de mensagens do mqtt-logger (padrão "mqtt_messages"). */
  messagesCollection?: string;
}

const NUM = { $convert: { input: '$payloadRaw', to: 'double', onError: null, onNull: null } };

export class MongoDataSource implements DataSource {
  private constructor(
    private readonly client: MongoClient,
    private readonly db: Db,
    private readonly messages: Collection<MsgDoc>,
  ) {}

  static async connect(opts: MongoOptions): Promise<MongoDataSource> {
    const client = new MongoClient(opts.uri, { serverSelectionTimeoutMS: 10_000, appName: 'm360-mcp' });
    await client.connect();
    const db = client.db(opts.dbName ?? 'iot');
    const ds = new MongoDataSource(client, db, db.collection<MsgDoc>(opts.messagesCollection ?? 'mqtt_messages'));
    await ds.ensureIndexes();
    return ds;
  }

  get properties(): Collection<PropertyDef> {
    return this.db.collection<PropertyDef>('m360_properties');
  }

  get principals(): Collection<Principal> {
    return this.db.collection<Principal>('m360_principals');
  }

  private async ensureIndexes(): Promise<void> {
    // Só nas coleções do MCP. Os índices de mqtt_messages são do mqtt-logger.
    await this.principals.createIndex({ tokenHash: 1 }, { unique: true });
    await this.principals.createIndex({ telegramChatId: 1 }, { unique: true, sparse: true });
  }

  async ping(): Promise<boolean> {
    try {
      await this.db.command({ ping: 1 });
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    await this.client.close();
  }

  listProperties(): Promise<PropertyDef[]> {
    return this.properties.find({}).sort({ _id: 1 }).toArray();
  }

  getProperty(key: string): Promise<PropertyDef | null> {
    return this.properties.findOne({ _id: key });
  }

  findPrincipalByTokenHash(hash: string): Promise<Principal | null> {
    return this.principals.findOne({ tokenHash: hash, disabled: { $ne: true } });
  }

  async latestByTopic(p: PropertyRef): Promise<MsgDoc[]> {
    // Mesmo plano do mqtt-logger (getLatestByTopic): prefixo ancorado + sort {topic, receivedAt}
    // deixa o Mongo responder com DISTINCT_SCAN no índice {topic, receivedAt}.
    const rows = await this.messages
      .aggregate<{ doc: MsgDoc }>([
        { $match: { topic: new RegExp(`^${escapeRegex(topicPrefix(p))}/`) } },
        { $sort: { topic: 1, receivedAt: -1 } },
        { $group: { _id: '$topic', doc: { $first: '$$ROOT' } } },
      ])
      .toArray();
    return rows.map((r) => r.doc);
  }

  messagesInRange(topic: RegExp, from: Date, to: Date, limit: number): Promise<MsgDoc[]> {
    return this.messages
      .find({ topic, receivedAt: { $gte: from, $lt: to } }, { projection: { _id: 0, topic: 1, payloadRaw: 1, payload: 1, receivedAt: 1 } })
      .sort({ receivedAt: 1 })
      .limit(limit)
      .toArray();
  }

  async series(p: PropertyRef, q: SeriesQuery): Promise<SeriesPoint[]> {
    const match: Document = {
      $match: {
        topic: nativeOutRegex(p, { nodeId: q.nodeId, childId: q.childId, command: C_SET, ack: 0, type: q.type }),
        receivedAt: { $gte: q.from, $lt: q.to },
      },
    };
    const base: Document[] = [match, { $addFields: { _num: NUM } }, { $match: { _num: { $ne: null } } }];
    if (q.bucket === 'raw') {
      const rows = await this.messages
        .aggregate<{ receivedAt: Date; _num: number }>([...base, { $sort: { receivedAt: 1 } }, { $limit: q.limit }])
        .toArray();
      return rows.map((r) => ({ t: r.receivedAt, value: r._num, count: 1 }));
    }
    const acc: Record<string, Document> = {
      avg: { $avg: '$_num' },
      min: { $min: '$_num' },
      max: { $max: '$_num' },
      last: { $last: '$_num' },
      count: { $sum: 1 },
    };
    const rows = await this.messages
      .aggregate<{ _id: Date; value: number; count: number }>([
        ...base,
        { $sort: { receivedAt: 1 } },
        {
          $group: {
            _id: { $dateTrunc: { date: '$receivedAt', unit: q.bucket, timezone: q.timezone } },
            value: acc[q.fn],
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: q.limit },
      ])
      .toArray();
    return rows.map((r) => ({ t: r._id, value: r.value, count: r.count }));
  }

  async numericStats(p: PropertyRef, from: Date, to: Date): Promise<TopicStats[]> {
    return this.messages
      .aggregate<TopicStats>([
        { $match: { topic: nativeOutRegex(p, { command: C_SET, ack: 0 }), receivedAt: { $gte: from, $lt: to } } },
        { $addFields: { _num: NUM } },
        { $match: { _num: { $ne: null } } },
        { $sort: { receivedAt: 1 } },
        {
          $group: {
            _id: '$topic',
            count: { $sum: 1 },
            min: { $min: '$_num' },
            max: { $max: '$_num' },
            avg: { $avg: '$_num' },
            last: { $last: '$_num' },
            lastAt: { $last: '$receivedAt' },
          },
        },
        { $project: { _id: 0, topic: '$_id', count: 1, min: 1, max: 1, avg: 1, last: 1, lastAt: 1 } },
      ])
      .toArray();
  }

  async eventCounts(p: PropertyRef, from: Date, to: Date): Promise<GatewayEventCount[]> {
    return this.messages
      .aggregate<GatewayEventCount>([
        { $match: { topic: `${topicPrefix(p)}/out/events`, receivedAt: { $gte: from, $lt: to } } },
        { $group: { _id: { $ifNull: ['$payload.event', 'desconhecido'] }, count: { $sum: 1 } } },
        { $project: { _id: 0, event: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ])
      .toArray();
  }

  countHeartbeats(p: PropertyRef, from: Date, to: Date): Promise<number> {
    return this.messages.countDocuments({
      topic: `${topicPrefix(p)}/out`,
      'payload.event': 'heartbeat',
      receivedAt: { $gte: from, $lt: to },
    });
  }
}
