{
  "id": "",
  "lang": "typescript",
  "global_cors": {
    "debug": true,
    "allow_origins_without_credentials": [
      "http://localhost:3000",
      "https://naito.one",
      "https://localhost",
    ],
    // the admin routes take the admin token in their own header
    "allow_headers": ["X-Admin-Token"],
    // the Android app serves its own files from this origin. its requests send the session token in `Authorization`, which Encore counts as credentials
    "allow_origins_with_credentials": ["http://localhost:3000", "https://localhost"],
  },
}
