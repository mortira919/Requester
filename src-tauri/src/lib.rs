use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};
use tokio::sync::Mutex;
use std::collections::HashMap;
use std::sync::Arc;
use futures_util::{SinkExt, StreamExt};
use tokio_tungstenite::{connect_async, tungstenite::Message};

// WebSocket connection state
struct WsState {
    connections: Mutex<HashMap<String, tokio::sync::mpsc::Sender<String>>>,
}

#[derive(Clone, Serialize)]
struct WsMessage {
    connection_id: String,
    message_type: String, // "message", "connected", "disconnected", "error"
    data: String,
    timestamp: u64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct HttpRequest {
    pub method: String,
    pub url: String,
    pub headers: Vec<(String, String)>,
    pub body: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct HttpResponse {
    pub status: u16,
    pub status_text: String,
    pub headers: Vec<(String, String)>,
    pub body: String,
    pub time_ms: u64,
    pub size_bytes: usize,
}

#[tauri::command]
async fn send_request(request: HttpRequest) -> Result<HttpResponse, String> {
    let start = std::time::Instant::now();

    let client = reqwest::Client::new();

    let mut req_builder = match request.method.to_uppercase().as_str() {
        "GET" => client.get(&request.url),
        "POST" => client.post(&request.url),
        "PUT" => client.put(&request.url),
        "DELETE" => client.delete(&request.url),
        "PATCH" => client.patch(&request.url),
        "HEAD" => client.head(&request.url),
        "OPTIONS" => client.request(reqwest::Method::OPTIONS, &request.url),
        _ => return Err(format!("Unsupported method: {}", request.method)),
    };

    for (key, value) in request.headers {
        req_builder = req_builder.header(&key, &value);
    }

    if let Some(body) = request.body {
        req_builder = req_builder.body(body);
    }

    let response = req_builder.send().await.map_err(|e| e.to_string())?;

    let status = response.status().as_u16();
    let status_text = response.status().canonical_reason().unwrap_or("Unknown").to_string();

    let headers: Vec<(String, String)> = response
        .headers()
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string()))
        .collect();

    let body = response.text().await.map_err(|e| e.to_string())?;
    let size_bytes = body.len();
    let time_ms = start.elapsed().as_millis() as u64;

    Ok(HttpResponse {
        status,
        status_text,
        headers,
        body,
        time_ms,
        size_bytes,
    })
}

#[tauri::command]
fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
async fn ws_connect(
    app: AppHandle,
    state: tauri::State<'_, Arc<WsState>>,
    connection_id: String,
    url: String,
) -> Result<(), String> {
    let (ws_stream, _) = connect_async(&url)
        .await
        .map_err(|e| format!("Failed to connect: {}", e))?;

    let (mut write, mut read) = ws_stream.split();

    // Channel for sending messages to WebSocket
    let (tx, mut rx) = tokio::sync::mpsc::channel::<String>(100);

    // Store the sender
    {
        let mut connections = state.connections.lock().await;
        connections.insert(connection_id.clone(), tx);
    }

    // Emit connected event
    let _ = app.emit("ws-message", WsMessage {
        connection_id: connection_id.clone(),
        message_type: "connected".to_string(),
        data: format!("Connected to {}", url),
        timestamp: std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_millis() as u64,
    });

    let app_clone = app.clone();
    let connection_id_clone = connection_id.clone();
    let state_clone = Arc::clone(&state.inner());

    // Spawn task to handle outgoing messages
    let write_handle = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if write.send(Message::Text(msg)).await.is_err() {
                break;
            }
        }
    });

    // Spawn task to handle incoming messages
    tokio::spawn(async move {
        while let Some(msg) = read.next().await {
            match msg {
                Ok(Message::Text(text)) => {
                    let _ = app_clone.emit("ws-message", WsMessage {
                        connection_id: connection_id_clone.clone(),
                        message_type: "message".to_string(),
                        data: text.to_string(),
                        timestamp: std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .unwrap()
                            .as_millis() as u64,
                    });
                }
                Ok(Message::Binary(data)) => {
                    let _ = app_clone.emit("ws-message", WsMessage {
                        connection_id: connection_id_clone.clone(),
                        message_type: "message".to_string(),
                        data: format!("[Binary: {} bytes]", data.len()),
                        timestamp: std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .unwrap()
                            .as_millis() as u64,
                    });
                }
                Ok(Message::Close(_)) | Err(_) => {
                    break;
                }
                _ => {}
            }
        }

        // Connection closed
        let _ = app_clone.emit("ws-message", WsMessage {
            connection_id: connection_id_clone.clone(),
            message_type: "disconnected".to_string(),
            data: "Connection closed".to_string(),
            timestamp: std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_millis() as u64,
        });

        // Clean up
        let mut connections = state_clone.connections.lock().await;
        connections.remove(&connection_id_clone);
        write_handle.abort();
    });

    Ok(())
}

#[tauri::command]
async fn ws_send(
    state: tauri::State<'_, Arc<WsState>>,
    connection_id: String,
    message: String,
) -> Result<(), String> {
    let connections = state.connections.lock().await;
    if let Some(tx) = connections.get(&connection_id) {
        tx.send(message).await.map_err(|e| e.to_string())?;
        Ok(())
    } else {
        Err("Connection not found".to_string())
    }
}

#[tauri::command]
async fn ws_disconnect(
    app: AppHandle,
    state: tauri::State<'_, Arc<WsState>>,
    connection_id: String,
) -> Result<(), String> {
    let mut connections = state.connections.lock().await;
    if connections.remove(&connection_id).is_some() {
        let _ = app.emit("ws-message", WsMessage {
            connection_id,
            message_type: "disconnected".to_string(),
            data: "Disconnected by user".to_string(),
            timestamp: std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_millis() as u64,
        });
        Ok(())
    } else {
        Err("Connection not found".to_string())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(Arc::new(WsState {
            connections: Mutex::new(HashMap::new()),
        }))
        .invoke_handler(tauri::generate_handler![
            send_request,
            get_app_version,
            ws_connect,
            ws_send,
            ws_disconnect
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
