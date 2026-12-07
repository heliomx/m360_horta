// Configuração só por variáveis de ambiente (segredos nunca no repositório).
export interface Config {
  mongoUri: string;
  mongoDb: string;
  messagesCollection: string;
  port: number;
  host: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const mongoUri = env['MONGODB_URI'];
  if (!mongoUri) throw new Error('MONGODB_URI é obrigatório.');
  const port = Number(env['PORT'] ?? '3100');
  if (!Number.isInteger(port) || port <= 0) throw new Error(`PORT inválida: ${env['PORT']}`);
  return {
    mongoUri,
    mongoDb: env['MONGODB_DB'] ?? 'iot',
    messagesCollection: env['MESSAGES_COLLECTION'] ?? 'mqtt_messages',
    port,
    host: env['HOST'] ?? '0.0.0.0',
  };
}
