import type { MsgDoc } from '../domain/messages.js';
import type { GatewayEventCount, TopicStats } from '../domain/report.js';
import type { Principal, PropertyDef } from '../registry.js';
import type { PropertyRef } from '../topic.js';

export type Bucket = 'raw' | 'hour' | 'day';
export type AggFn = 'avg' | 'min' | 'max' | 'last' | 'count';

export interface SeriesPoint {
  t: Date;
  value: number;
  count: number;
}

export interface SeriesQuery {
  nodeId: number;
  childId: number;
  type: number;
  from: Date;
  to: Date;
  bucket: Bucket;
  fn: AggFn;
  timezone: string;
  limit: number;
}

/** Tudo o que as ferramentas leem. A implementação Mongo fica em mongo.ts; os testes usam a mesma. */
export interface DataSource {
  listProperties(): Promise<PropertyDef[]>;
  getProperty(key: string): Promise<PropertyDef | null>;
  findPrincipalByTokenHash(hash: string): Promise<Principal | null>;

  /** Último documento de cada tópico sob m360/{UF}/{CAR}/. */
  latestByTopic(p: PropertyRef): Promise<MsgDoc[]>;
  /** Documentos cujo tópico casa com `topic`, em ordem cronológica. */
  messagesInRange(topic: RegExp, from: Date, to: Date, limit: number): Promise<MsgDoc[]>;
  series(p: PropertyRef, q: SeriesQuery): Promise<SeriesPoint[]>;
  /** Estatística por tópico das leituras numéricas (C_SET, ack=0) no período. */
  numericStats(p: PropertyRef, from: Date, to: Date): Promise<TopicStats[]>;
  eventCounts(p: PropertyRef, from: Date, to: Date): Promise<GatewayEventCount[]>;
  countHeartbeats(p: PropertyRef, from: Date, to: Date): Promise<number>;
}
