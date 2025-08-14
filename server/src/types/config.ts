export interface ServerConfig {
  port: number;
  cors: {
    origin: string[];
    credentials: boolean;
  };
}

export interface AppConfig {
  server: ServerConfig;
  nodeEnv: string;
}