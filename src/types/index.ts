export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

export interface KeyValue {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface HttpRequest {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers: KeyValue[];
  params: KeyValue[];
  body: string;
  bodyType: 'none' | 'json' | 'text' | 'form-data';
  preRequestScript?: string;
  testScript?: string;
}

export interface HttpResponse {
  status: number;
  statusText: string;
  headers: [string, string][];
  body: string;
  timeMs: number;
  sizeBytes: number;
}

export interface Collection {
  id: string;
  name: string;
  requests: HttpRequest[];
  createdAt: number;
  updatedAt: number;
}

export interface Environment {
  id: string;
  name: string;
  variables: KeyValue[];
}

export interface HistoryEntry {
  id: string;
  method: HttpMethod;
  url: string;
  status: number;
  timeMs: number;
  timestamp: number;
}

export interface AppState {
  collections: Collection[];
  activeCollectionId: string | null;
  activeRequestId: string | null;
  activeEnvironmentId: string | null;
  environments: Environment[];
  history: HistoryEntry[];
}

// WebSocket types
export interface WsMessage {
  connection_id: string;
  message_type: 'message' | 'connected' | 'disconnected' | 'error';
  data: string;
  timestamp: number;
}

export interface WsLogEntry {
  id: string;
  type: 'sent' | 'received' | 'system';
  data: string;
  timestamp: number;
}
