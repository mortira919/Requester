import type { HttpRequest } from '@/types'

export type CodeLanguage =
  | 'javascript-fetch'
  | 'javascript-axios'
  | 'python-requests'
  | 'go'
  | 'rust'
  | 'php'
  | 'curl'

interface GenerateCodeOptions {
  request: HttpRequest
  language: CodeLanguage
}

export function generateCode({ request, language }: GenerateCodeOptions): string {
  const url = request.url
  const method = request.method
  const headers = request.headers.filter((h) => h.enabled && h.key)
  const body = request.body && request.bodyType !== 'none' ? request.body : null

  switch (language) {
    case 'javascript-fetch':
      return generateJavaScriptFetch(url, method, headers, body)
    case 'javascript-axios':
      return generateJavaScriptAxios(url, method, headers, body)
    case 'python-requests':
      return generatePythonRequests(url, method, headers, body)
    case 'go':
      return generateGo(url, method, headers, body)
    case 'rust':
      return generateRust(url, method, headers, body)
    case 'php':
      return generatePhp(url, method, headers, body)
    case 'curl':
      return generateCurl(url, method, headers, body)
    default:
      return '// Unsupported language'
  }
}

function generateJavaScriptFetch(
  url: string,
  method: string,
  headers: { key: string; value: string }[],
  body: string | null
): string {
  const headersObj = headers.reduce((acc, h) => ({ ...acc, [h.key]: h.value }), {})
  const hasHeaders = headers.length > 0
  const hasBody = body !== null

  let code = `const response = await fetch('${url}', {
  method: '${method}'`

  if (hasHeaders) {
    code += `,
  headers: ${JSON.stringify(headersObj, null, 4).split('\n').join('\n  ')}`
  }

  if (hasBody) {
    code += `,
  body: ${JSON.stringify(body)}`
  }

  code += `
});

const data = await response.json();
console.log(data);`

  return code
}

function generateJavaScriptAxios(
  url: string,
  method: string,
  headers: { key: string; value: string }[],
  body: string | null
): string {
  const headersObj = headers.reduce((acc, h) => ({ ...acc, [h.key]: h.value }), {})
  const hasHeaders = headers.length > 0
  const hasBody = body !== null

  let code = `import axios from 'axios';

const response = await axios({
  method: '${method.toLowerCase()}',
  url: '${url}'`

  if (hasHeaders) {
    code += `,
  headers: ${JSON.stringify(headersObj, null, 4).split('\n').join('\n  ')}`
  }

  if (hasBody) {
    code += `,
  data: ${body}`
  }

  code += `
});

console.log(response.data);`

  return code
}

function generatePythonRequests(
  url: string,
  method: string,
  headers: { key: string; value: string }[],
  body: string | null
): string {
  const headersObj = headers.reduce((acc, h) => ({ ...acc, [h.key]: h.value }), {})
  const hasHeaders = headers.length > 0
  const hasBody = body !== null

  let code = `import requests

response = requests.${method.toLowerCase()}(
    '${url}'`

  if (hasHeaders) {
    code += `,
    headers=${JSON.stringify(headersObj)}`
  }

  if (hasBody) {
    code += `,
    json=${body}`
  }

  code += `
)

print(response.json())`

  return code
}

function generateGo(
  url: string,
  method: string,
  headers: { key: string; value: string }[],
  body: string | null
): string {
  const hasBody = body !== null

  let code = `package main

import (
    "fmt"
    "io"
    "net/http"${hasBody ? '\n    "strings"' : ''}
)

func main() {
    client := &http.Client{}
    `

  if (hasBody) {
    code += `body := strings.NewReader(\`${body}\`)
    req, err := http.NewRequest("${method}", "${url}", body)`
  } else {
    code += `req, err := http.NewRequest("${method}", "${url}", nil)`
  }

  code += `
    if err != nil {
        panic(err)
    }
`

  for (const h of headers) {
    code += `    req.Header.Add("${h.key}", "${h.value}")\n`
  }

  code += `
    resp, err := client.Do(req)
    if err != nil {
        panic(err)
    }
    defer resp.Body.Close()

    respBody, err := io.ReadAll(resp.Body)
    if err != nil {
        panic(err)
    }

    fmt.Println(string(respBody))
}`

  return code
}

function generateRust(
  url: string,
  method: string,
  headers: { key: string; value: string }[],
  body: string | null
): string {
  const hasBody = body !== null

  let code = `use reqwest;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = reqwest::Client::new();

    let response = client
        .${method.toLowerCase()}("${url}")`

  for (const h of headers) {
    code += `
        .header("${h.key}", "${h.value}")`
  }

  if (hasBody) {
    code += `
        .body(r#"${body}"#)`
  }

  code += `
        .send()
        .await?;

    let body = response.text().await?;
    println!("{}", body);

    Ok(())
}`

  return code
}

function generatePhp(
  url: string,
  method: string,
  headers: { key: string; value: string }[],
  body: string | null
): string {
  const hasBody = body !== null

  let code = `<?php

$curl = curl_init();

curl_setopt_array($curl, [
    CURLOPT_URL => '${url}',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => '${method}'`

  if (headers.length > 0) {
    const headerStrings = headers.map((h) => `'${h.key}: ${h.value}'`).join(',\n        ')
    code += `,
    CURLOPT_HTTPHEADER => [
        ${headerStrings}
    ]`
  }

  if (hasBody) {
    code += `,
    CURLOPT_POSTFIELDS => '${body?.replace(/'/g, "\\'")}'`
  }

  code += `
]);

$response = curl_exec($curl);
$err = curl_error($curl);

curl_close($curl);

if ($err) {
    echo "Error: " . $err;
} else {
    echo $response;
}
?>`

  return code
}

function generateCurl(
  url: string,
  method: string,
  headers: { key: string; value: string }[],
  body: string | null
): string {
  let cmd = `curl -X ${method}`

  for (const h of headers) {
    cmd += ` \\\n  -H '${h.key}: ${h.value}'`
  }

  if (body) {
    cmd += ` \\\n  -d '${body.replace(/'/g, "'\\''")}'`
  }

  cmd += ` \\\n  '${url}'`

  return cmd
}

export const CODE_LANGUAGES: { id: CodeLanguage; name: string; extension: string }[] = [
  { id: 'javascript-fetch', name: 'JavaScript (Fetch)', extension: 'js' },
  { id: 'javascript-axios', name: 'JavaScript (Axios)', extension: 'js' },
  { id: 'python-requests', name: 'Python (Requests)', extension: 'py' },
  { id: 'go', name: 'Go', extension: 'go' },
  { id: 'rust', name: 'Rust', extension: 'rs' },
  { id: 'php', name: 'PHP (cURL)', extension: 'php' },
  { id: 'curl', name: 'cURL', extension: 'sh' },
]
