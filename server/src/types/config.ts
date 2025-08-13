export interface DatabaseConfig {
  uri: string;
  dbName: string;
}

export interface ServerConfig {
  port: number;
  cors: {
    origin: string[];
    credentials: boolean;
  };
}

export interface AppConfig {
  database: DatabaseConfig;
  server: ServerConfig;
  nodeEnv: string;
}