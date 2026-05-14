# Logging Middleware

Reusable logging client for the evaluation test server.

API
```
Log(stack, level, packageName, message, options)
```

Options (all optional)
- `baseUrl`: override the default API endpoint
- `authToken`: auth token for the protected route
- `authHeader`: header name for the token (default: `Authorization`)
- `authScheme`: auth scheme (default: `Bearer`)
- `headers`: extra headers to merge
- `fetch`: custom fetch implementation (useful for tests)

Allowed values (lower case only)
- stack: `backend`, `frontend`
- level: `debug`, `info`, `warn`, `error`, `fatal`
- backend packages: `cache`, `controller`, `cron_job`, `db`, `domain`, `handler`, `repository`, `route`, `service`
- frontend packages: `api`, `component`, `hook`, `page`, `state`, `style`
- shared packages: `auth`, `config`, `middleware`, `utils`

Example
```js
const { Log, createLogger } = require("./index");

Log("backend", "error", "handler", "received string, expected bool", {
	authToken: process.env.LOG_API_TOKEN,
});

const logDb = createLogger({
	stack: "backend",
	packageName: "db",
	authToken: process.env.LOG_API_TOKEN,
});

logDb("fatal", "Critical database connection failure.");
```
