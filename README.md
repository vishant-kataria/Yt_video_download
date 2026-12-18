# Local video downloader

A Node.js and Express project that connects a browser interface to a local media download process. Use it only for material you own or have permission to download.

### Start locally

```sh
npm ci
npm test
npm start
```

Open [localhost:4000](http://localhost:4000/). Keep the server local. The server expects the platform-specific `yt-dlp` executable installed by `youtube-dl-exec`. If the executable is missing, check the dependency installation log.

### Code map

- [Browser interface](public/index.html) and [client logic](public/script.js) collect input and display progress.
- [Express server](server.js) manages requests and invokes the downloader.
- [Server tests](server.test.js) run through Node’s built-in test runner.

Keep any local cookies, downloaded files and logs private.
