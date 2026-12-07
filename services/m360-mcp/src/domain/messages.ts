// Forma mínima de um documento de mqtt_messages (gravado pelo mqtt-logger).
export interface MsgDoc {
  topic: string;
  payloadRaw: string;
  payload?: Record<string, unknown>;
  receivedAt: Date;
}
