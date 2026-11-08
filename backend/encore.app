{
  "id": "",
  "lang": "typescript",
  "global_cors": {
    "debug": true,
    "allow_origins_without_credentials": [
      "http://localhost:3000",
      "https://naito.one",
    ],
    // the admin routes take the admin token in their own header
    "allow_headers": ["X-Admin-Token"],
    "allow_origins_with_credentials": ["http://localhost:3000"],
  },
  "build": { "worker_pooling": true },
}
