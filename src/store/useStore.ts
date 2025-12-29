import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { invoke } from '@tauri-apps/api/core';
import type { Collection, HttpRequest, HttpResponse, Environment, HttpMethod, KeyValue, HistoryEntry } from '../types';
import { replaceVariables } from '../utils/variables';
import { runPreRequestScript } from '../utils/scriptRunner';

type Theme = 'dark' | 'light';

interface RequestState {
  collections: Collection[];
  environments: Environment[];
  history: HistoryEntry[];
  activeCollectionId: string | null;
  activeRequestId: string | null;
  activeEnvironmentId: string | null;
  currentResponse: HttpResponse | null;
  isLoading: boolean;
  theme: Theme;

  // Actions
  createCollection: (name: string) => void;
  deleteCollection: (id: string) => void;
  createRequest: (collectionId: string, name: string) => void;
  updateRequest: (collectionId: string, requestId: string, updates: Partial<HttpRequest>) => void;
  deleteRequest: (collectionId: string, requestId: string) => void;
  setActiveCollection: (id: string | null) => void;
  setActiveRequest: (id: string | null) => void;
  setResponse: (response: HttpResponse | null) => void;
  setLoading: (loading: boolean) => void;
  getActiveRequest: () => HttpRequest | null;

  // Environment actions
  createEnvironment: (name: string) => void;
  setActiveEnvironment: (id: string | null) => void;
  updateEnvironmentVariable: (envId: string, variable: KeyValue) => void;

  // Theme
  toggleTheme: () => void;

  // Send request
  sendRequest: () => Promise<void>;

  // History
  clearHistory: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

const createDefaultRequest = (name: string): HttpRequest => ({
  id: generateId(),
  name,
  method: 'GET' as HttpMethod,
  url: '',
  headers: [],
  params: [],
  body: '',
  bodyType: 'none',
});

export const useStore = create<RequestState>()(
  persist(
    (set, get) => ({
      collections: [],
      environments: [],
      history: [],
      activeCollectionId: null,
      activeRequestId: null,
      activeEnvironmentId: null,
      currentResponse: null,
      isLoading: false,
      theme: 'dark',

      createCollection: (name: string) => {
        const newCollection: Collection = {
          id: generateId(),
          name,
          requests: [createDefaultRequest('New Request')],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((state) => ({
          collections: [...state.collections, newCollection],
          activeCollectionId: newCollection.id,
          activeRequestId: newCollection.requests[0].id,
        }));
      },

      deleteCollection: (id: string) => {
        set((state) => ({
          collections: state.collections.filter((c) => c.id !== id),
          activeCollectionId: state.activeCollectionId === id ? null : state.activeCollectionId,
        }));
      },

      createRequest: (collectionId: string, name: string) => {
        const newRequest = createDefaultRequest(name);
        set((state) => ({
          collections: state.collections.map((c) =>
            c.id === collectionId
              ? { ...c, requests: [...c.requests, newRequest], updatedAt: Date.now() }
              : c
          ),
          activeRequestId: newRequest.id,
        }));
      },

      updateRequest: (collectionId: string, requestId: string, updates: Partial<HttpRequest>) => {
        set((state) => ({
          collections: state.collections.map((c) =>
            c.id === collectionId
              ? {
                  ...c,
                  requests: c.requests.map((r) =>
                    r.id === requestId ? { ...r, ...updates } : r
                  ),
                  updatedAt: Date.now(),
                }
              : c
          ),
        }));
      },

      deleteRequest: (collectionId: string, requestId: string) => {
        set((state) => ({
          collections: state.collections.map((c) =>
            c.id === collectionId
              ? { ...c, requests: c.requests.filter((r) => r.id !== requestId) }
              : c
          ),
          activeRequestId: state.activeRequestId === requestId ? null : state.activeRequestId,
        }));
      },

      setActiveCollection: (id: string | null) => {
        set({ activeCollectionId: id });
      },

      setActiveRequest: (id: string | null) => {
        set({ activeRequestId: id, currentResponse: null });
      },

      setResponse: (response: HttpResponse | null) => {
        set({ currentResponse: response });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      getActiveRequest: () => {
        const state = get();
        if (!state.activeCollectionId || !state.activeRequestId) return null;
        const collection = state.collections.find((c) => c.id === state.activeCollectionId);
        return collection?.requests.find((r) => r.id === state.activeRequestId) || null;
      },

      createEnvironment: (name: string) => {
        const newEnv: Environment = {
          id: generateId(),
          name,
          variables: [],
        };
        set((state) => ({
          environments: [...state.environments, newEnv],
        }));
      },

      setActiveEnvironment: (id: string | null) => {
        set({ activeEnvironmentId: id });
      },

      updateEnvironmentVariable: (envId: string, variable: KeyValue) => {
        set((state) => ({
          environments: state.environments.map((e) =>
            e.id === envId
              ? {
                  ...e,
                  variables: e.variables.some((v) => v.id === variable.id)
                    ? e.variables.map((v) => (v.id === variable.id ? variable : v))
                    : [...e.variables, variable],
                }
              : e
          ),
        }));
      },

      toggleTheme: () => {
        set((state) => {
          const newTheme = state.theme === 'dark' ? 'light' : 'dark';
          // Update document class for CSS
          if (newTheme === 'light') {
            document.documentElement.classList.add('light');
          } else {
            document.documentElement.classList.remove('light');
          }
          return { theme: newTheme };
        });
      },

      sendRequest: async () => {
        const state = get();
        const request = state.getActiveRequest();
        if (!request || !request.url || state.isLoading) return;

        // Get active environment variables
        const activeEnv = state.environments.find((e) => e.id === state.activeEnvironmentId);
        let variables = activeEnv?.variables || [];

        set({ isLoading: true, currentResponse: null });

        try {
          // Run pre-request script if exists
          let modifiedHeaders: Record<string, string> | undefined;
          let modifiedBody: string | undefined;
          let modifiedUrl: string | undefined;

          if (request.preRequestScript) {
            const scriptResult = runPreRequestScript(
              request.preRequestScript,
              {
                url: request.url,
                method: request.method,
                headers: request.headers,
                body: request.body || null,
              },
              variables
            );

            // Log script output to console for debugging
            if (scriptResult.logs.length > 0) {
              console.log('[Pre-request Script]', ...scriptResult.logs);
            }

            if (!scriptResult.success) {
              throw new Error(`Script error: ${scriptResult.error}`);
            }

            // Update variables from script
            variables = scriptResult.updatedVariables;

            // Apply script modifications
            if (scriptResult.modifiedRequest) {
              modifiedHeaders = scriptResult.modifiedRequest.headers;
              modifiedBody = scriptResult.modifiedRequest.body;
              modifiedUrl = scriptResult.modifiedRequest.url;
            }
          }

          // Replace variables in headers (use modified headers if available)
          const headers: [string, string][] = modifiedHeaders
            ? Object.entries(modifiedHeaders).map(([k, v]) => [
                replaceVariables(k, variables),
                replaceVariables(v, variables),
              ])
            : request.headers
                .filter((h) => h.enabled && h.key)
                .map((h) => [
                  replaceVariables(h.key, variables),
                  replaceVariables(h.value, variables),
                ]);

          // Replace variables in URL and params
          let url = replaceVariables(modifiedUrl || request.url, variables);
          const enabledParams = request.params.filter((p) => p.enabled && p.key);
          if (enabledParams.length > 0) {
            const searchParams = new URLSearchParams();
            enabledParams.forEach((p) =>
              searchParams.append(
                replaceVariables(p.key, variables),
                replaceVariables(p.value, variables)
              )
            );
            url += (url.includes('?') ? '&' : '?') + searchParams.toString();
          }

          // Replace variables in body (use modified body if available)
          const bodyContent = modifiedBody !== undefined ? modifiedBody : request.body;
          const body = bodyContent ? replaceVariables(bodyContent, variables) : null;

          const response = await invoke<{
            status: number;
            status_text: string;
            headers: [string, string][];
            body: string;
            time_ms: number;
            size_bytes: number;
          }>('send_request', {
            request: {
              method: request.method,
              url,
              headers,
              body,
            },
          });

          // Add to history
          const historyEntry: HistoryEntry = {
            id: generateId(),
            method: request.method,
            url: url,
            status: response.status,
            timeMs: response.time_ms,
            timestamp: Date.now(),
          };

          set((state) => ({
            currentResponse: {
              status: response.status,
              statusText: response.status_text,
              headers: response.headers,
              body: response.body,
              timeMs: response.time_ms,
              sizeBytes: response.size_bytes,
            },
            isLoading: false,
            // Keep only last 50 history entries
            history: [historyEntry, ...state.history].slice(0, 50),
          }));
        } catch (error) {
          // Add failed request to history too
          const historyEntry: HistoryEntry = {
            id: generateId(),
            method: request.method,
            url: request.url,
            status: 0,
            timeMs: 0,
            timestamp: Date.now(),
          };

          set((state) => ({
            currentResponse: {
              status: 0,
              statusText: 'Error',
              headers: [],
              body: String(error),
              timeMs: 0,
              sizeBytes: 0,
            },
            isLoading: false,
            history: [historyEntry, ...state.history].slice(0, 50),
          }));
        }
      },

      clearHistory: () => {
        set({ history: [] });
      },
    }),
    {
      name: 'requester-storage',
    }
  )
);
