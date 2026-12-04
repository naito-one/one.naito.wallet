{
  "id": "",
  "lang": "typescript",
  "global_cors": {
    "debug": true,
    "allow_origins_without_credentials": [
      "http://localhost:3000",
      "https://naito.one",
      // the Android app serves its own files from this origin
      "https://localhost",
    ],
    // the admin routes take the admin token in their own header
    "allow_headers": ["X-Admin-Token"],
    "allow_origins_with_credentials": ["http://localhost:3000"],
  },
}
