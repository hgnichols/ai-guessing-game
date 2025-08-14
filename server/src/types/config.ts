export interface ServerConfig {
  port: number;
  cors: {
    origin: (string | RegExp)[];
    credentials: boolean;
  };
}

export interface AppConfig {
  server: ServerConfig;
  nodeEnv: string;
}