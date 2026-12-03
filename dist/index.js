import { createRequire as __formylRequire } from 'node:module';const require = __formylRequire(import.meta.url);

// ../cli/src/runner.ts
import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { access, mkdtemp, rm as rm2 } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join as join2, resolve } from "node:path";

// ../../node_modules/.pnpm/openapi-fetch@0.17.0/node_modules/openapi-fetch/dist/index.mjs
var PATH_PARAM_RE = /\{[^{}]+\}/g;
var supportsRequestInitExt = () => {
  return typeof process === "object" && Number.parseInt(process?.versions?.node?.substring(0, 2)) >= 18 && process.versions.undici;
};
function randomID() {
  return Math.random().toString(36).slice(2, 11);
}
function createClient(clientOptions) {
  let {
    baseUrl = "",
    Request: CustomRequest = globalThis.Request,
    fetch: baseFetch = globalThis.fetch,
    querySerializer: globalQuerySerializer,
    bodySerializer: globalBodySerializer,
    pathSerializer: globalPathSerializer,
    headers: baseHeaders,
    requestInitExt = void 0,
    ...baseOptions
  } = { ...clientOptions };
  requestInitExt = supportsRequestInitExt() ? requestInitExt : void 0;
  baseUrl = removeTrailingSlash(baseUrl);
  const globalMiddlewares = [];
  async function coreFetch(schemaPath, fetchOptions) {
    const {
      baseUrl: localBaseUrl,
      fetch = baseFetch,
      Request = CustomRequest,
      headers,
      params = {},
      parseAs = "json",
      querySerializer: requestQuerySerializer,
      bodySerializer = globalBodySerializer ?? defaultBodySerializer,
      pathSerializer: requestPathSerializer,
      body,
      middleware: requestMiddlewares = [],
      ...init
    } = fetchOptions || {};
    let finalBaseUrl = baseUrl;
    if (localBaseUrl) {
      finalBaseUrl = removeTrailingSlash(localBaseUrl) ?? baseUrl;
    }
    let querySerializer = typeof globalQuerySerializer === "function" ? globalQuerySerializer : createQuerySerializer(globalQuerySerializer);
    if (requestQuerySerializer) {
      querySerializer = typeof requestQuerySerializer === "function" ? requestQuerySerializer : createQuerySerializer({
        ...typeof globalQuerySerializer === "object" ? globalQuerySerializer : {},
        ...requestQuerySerializer
      });
    }
    const pathSerializer = requestPathSerializer || globalPathSerializer || defaultPathSerializer;
    const serializedBody = body === void 0 ? void 0 : bodySerializer(
      body,
      // Note: we declare mergeHeaders() both here and below because it’s a bit of a chicken-or-egg situation:
      // bodySerializer() needs all headers so we aren’t dropping ones set by the user, however,
      // the result of this ALSO sets the lowest-priority content-type header. So we re-merge below,
      // setting the content-type at the very beginning to be overwritten.
      // Lastly, based on the way headers work, it’s not a simple “present-or-not” check becauase null intentionally un-sets headers.
      mergeHeaders(baseHeaders, headers, params.header)
    );
    const finalHeaders = mergeHeaders(
      // with no body, we should not to set Content-Type
      serializedBody === void 0 || // if serialized body is FormData; browser will correctly set Content-Type & boundary expression
      serializedBody instanceof FormData ? {} : {
        "Content-Type": "application/json"
      },
      baseHeaders,
      headers,
      params.header
    );
    const finalMiddlewares = [...globalMiddlewares, ...requestMiddlewares];
    const requestInit = {
      redirect: "follow",
      ...baseOptions,
      ...init,
      body: serializedBody,
      headers: finalHeaders
    };
    let id;
    let options;
    let request = new Request(
      createFinalURL(schemaPath, { baseUrl: finalBaseUrl, params, querySerializer, pathSerializer }),
      requestInit
    );
    let response;
    for (const key in init) {
      if (!(key in request)) {
        request[key] = init[key];
      }
    }
    if (finalMiddlewares.length) {
      id = randomID();
      options = Object.freeze({
        baseUrl: finalBaseUrl,
        fetch,
        parseAs,
        querySerializer,
        bodySerializer,
        pathSerializer
      });
      for (const m of finalMiddlewares) {
        if (m && typeof m === "object" && typeof m.onRequest === "function") {
          const result = await m.onRequest({
            request,
            schemaPath,
            params,
            options,
            id
          });
          if (result) {
            if (result instanceof Request) {
              request = result;
            } else if (result instanceof Response) {
              response = result;
              break;
            } else {
              throw new Error("onRequest: must return new Request() or Response() when modifying the request");
            }
          }
        }
      }
    }
    if (!response) {
      try {
        response = await fetch(request, requestInitExt);
      } catch (error2) {
        let errorAfterMiddleware = error2;
        if (finalMiddlewares.length) {
          for (let i = finalMiddlewares.length - 1; i >= 0; i--) {
            const m = finalMiddlewares[i];
            if (m && typeof m === "object" && typeof m.onError === "function") {
              const result = await m.onError({
                request,
                error: errorAfterMiddleware,
                schemaPath,
                params,
                options,
                id
              });
              if (result) {
                if (result instanceof Response) {
                  errorAfterMiddleware = void 0;
                  response = result;
                  break;
                }
                if (result instanceof Error) {
                  errorAfterMiddleware = result;
                  continue;
                }
                throw new Error("onError: must return new Response() or instance of Error");
              }
            }
          }
        }
        if (errorAfterMiddleware) {
          throw errorAfterMiddleware;
        }
      }
      if (finalMiddlewares.length) {
        for (let i = finalMiddlewares.length - 1; i >= 0; i--) {
          const m = finalMiddlewares[i];
          if (m && typeof m === "object" && typeof m.onResponse === "function") {
            const result = await m.onResponse({
              request,
              response,
              schemaPath,
              params,
              options,
              id
            });
            if (result) {
              if (!(result instanceof Response)) {
                throw new Error("onResponse: must return new Response() when modifying the response");
              }
              response = result;
            }
          }
        }
      }
    }
    const contentLength = response.headers.get("Content-Length");
    if (response.status === 204 || request.method === "HEAD" || contentLength === "0" && !response.headers.get("Transfer-Encoding")?.includes("chunked")) {
      return response.ok ? { data: void 0, response } : { error: void 0, response };
    }
    if (response.ok) {
      const getResponseData = async () => {
        if (parseAs === "stream") {
          return response.body;
        }
        if (parseAs === "json" && !contentLength) {
          const raw = await response.text();
          return raw ? JSON.parse(raw) : void 0;
        }
        return await response[parseAs]();
      };
      return { data: await getResponseData(), response };
    }
    let error = await response.text();
    try {
      error = JSON.parse(error);
    } catch {
    }
    return { error, response };
  }
  return {
    request(method, url, init) {
      return coreFetch(url, { ...init, method: method.toUpperCase() });
    },
    /** Call a GET endpoint */
    GET(url, init) {
      return coreFetch(url, { ...init, method: "GET" });
    },
    /** Call a PUT endpoint */
    PUT(url, init) {
      return coreFetch(url, { ...init, method: "PUT" });
    },
    /** Call a POST endpoint */
    POST(url, init) {
      return coreFetch(url, { ...init, method: "POST" });
    },
    /** Call a DELETE endpoint */
    DELETE(url, init) {
      return coreFetch(url, { ...init, method: "DELETE" });
    },
    /** Call a OPTIONS endpoint */
    OPTIONS(url, init) {
      return coreFetch(url, { ...init, method: "OPTIONS" });
    },
    /** Call a HEAD endpoint */
    HEAD(url, init) {
      return coreFetch(url, { ...init, method: "HEAD" });
    },
    /** Call a PATCH endpoint */
    PATCH(url, init) {
      return coreFetch(url, { ...init, method: "PATCH" });
    },
    /** Call a TRACE endpoint */
    TRACE(url, init) {
      return coreFetch(url, { ...init, method: "TRACE" });
    },
    /** Register middleware */
    use(...middleware) {
      for (const m of middleware) {
        if (!m) {
          continue;
        }
        if (typeof m !== "object" || !("onRequest" in m || "onResponse" in m || "onError" in m)) {
          throw new Error("Middleware must be an object with one of `onRequest()`, `onResponse() or `onError()`");
        }
        globalMiddlewares.push(m);
      }
    },
    /** Unregister middleware */
    eject(...middleware) {
      for (const m of middleware) {
        const i = globalMiddlewares.indexOf(m);
        if (i !== -1) {
          globalMiddlewares.splice(i, 1);
        }
      }
    }
  };
}
function serializePrimitiveParam(name, value, options) {
  if (value === void 0 || value === null) {
    return "";
  }
  if (typeof value === "object") {
    throw new Error(
      "Deeply-nested arrays/objects aren\u2019t supported. Provide your own `querySerializer()` to handle these."
    );
  }
  return `${name}=${options?.allowReserved === true ? value : encodeURIComponent(value)}`;
}
function serializeObjectParam(name, value, options) {
  if (!value || typeof value !== "object") {
    return "";
  }
  const values = [];
  const joiner = {
    simple: ",",
    label: ".",
    matrix: ";"
  }[options.style] || "&";
  if (options.style !== "deepObject" && options.explode === false) {
    for (const k in value) {
      values.push(k, options.allowReserved === true ? value[k] : encodeURIComponent(value[k]));
    }
    const final2 = values.join(",");
    switch (options.style) {
      case "form": {
        return `${name}=${final2}`;
      }
      case "label": {
        return `.${final2}`;
      }
      case "matrix": {
        return `;${name}=${final2}`;
      }
      default: {
        return final2;
      }
    }
  }
  for (const k in value) {
    const finalName = options.style === "deepObject" ? `${name}[${k}]` : k;
    values.push(serializePrimitiveParam(finalName, value[k], options));
  }
  const final = values.join(joiner);
  return options.style === "label" || options.style === "matrix" ? `${joiner}${final}` : final;
}
function serializeArrayParam(name, value, options) {
  if (!Array.isArray(value)) {
    return "";
  }
  if (options.explode === false) {
    const joiner2 = { form: ",", spaceDelimited: "%20", pipeDelimited: "|" }[options.style] || ",";
    const final = (options.allowReserved === true ? value : value.map((v) => encodeURIComponent(v))).join(joiner2);
    switch (options.style) {
      case "simple": {
        return final;
      }
      case "label": {
        return `.${final}`;
      }
      case "matrix": {
        return `;${name}=${final}`;
      }
      // case "spaceDelimited":
      // case "pipeDelimited":
      default: {
        return `${name}=${final}`;
      }
    }
  }
  const joiner = { simple: ",", label: ".", matrix: ";" }[options.style] || "&";
  const values = [];
  for (const v of value) {
    if (options.style === "simple" || options.style === "label") {
      values.push(options.allowReserved === true ? v : encodeURIComponent(v));
    } else {
      values.push(serializePrimitiveParam(name, v, options));
    }
  }
  return options.style === "label" || options.style === "matrix" ? `${joiner}${values.join(joiner)}` : values.join(joiner);
}
function createQuerySerializer(options) {
  return function querySerializer(queryParams) {
    const search = [];
    if (queryParams && typeof queryParams === "object") {
      for (const name in queryParams) {
        const value = queryParams[name];
        if (value === void 0 || value === null) {
          continue;
        }
        if (Array.isArray(value)) {
          if (value.length === 0) {
            continue;
          }
          search.push(
            serializeArrayParam(name, value, {
              style: "form",
              explode: true,
              ...options?.array,
              allowReserved: options?.allowReserved || false
            })
          );
          continue;
        }
        if (typeof value === "object") {
          search.push(
            serializeObjectParam(name, value, {
              style: "deepObject",
              explode: true,
              ...options?.object,
              allowReserved: options?.allowReserved || false
            })
          );
          continue;
        }
        search.push(serializePrimitiveParam(name, value, options));
      }
    }
    return search.join("&");
  };
}
function defaultPathSerializer(pathname, pathParams) {
  let nextURL = pathname;
  for (const match of pathname.match(PATH_PARAM_RE) ?? []) {
    let name = match.substring(1, match.length - 1);
    let explode = false;
    let style = "simple";
    if (name.endsWith("*")) {
      explode = true;
      name = name.substring(0, name.length - 1);
    }
    if (name.startsWith(".")) {
      style = "label";
      name = name.substring(1);
    } else if (name.startsWith(";")) {
      style = "matrix";
      name = name.substring(1);
    }
    if (!pathParams || pathParams[name] === void 0 || pathParams[name] === null) {
      continue;
    }
    const value = pathParams[name];
    if (Array.isArray(value)) {
      nextURL = nextURL.replace(match, serializeArrayParam(name, value, { style, explode }));
      continue;
    }
    if (typeof value === "object") {
      nextURL = nextURL.replace(match, serializeObjectParam(name, value, { style, explode }));
      continue;
    }
    if (style === "matrix") {
      nextURL = nextURL.replace(match, `;${serializePrimitiveParam(name, value)}`);
      continue;
    }
    nextURL = nextURL.replace(match, style === "label" ? `.${encodeURIComponent(value)}` : encodeURIComponent(value));
  }
  return nextURL;
}
function defaultBodySerializer(body, headers) {
  if (body instanceof FormData) {
    return body;
  }
  if (headers) {
    const contentType = headers.get instanceof Function ? headers.get("Content-Type") ?? headers.get("content-type") : headers["Content-Type"] ?? headers["content-type"];
    if (contentType === "application/x-www-form-urlencoded") {
      return new URLSearchParams(body).toString();
    }
  }
  return JSON.stringify(body);
}
function createFinalURL(pathname, options) {
  let finalURL = `${options.baseUrl}${pathname}`;
  if (options.params?.path) {
    finalURL = options.pathSerializer(finalURL, options.params.path);
  }
  let search = options.querySerializer(options.params.query ?? {});
  if (search.startsWith("?")) {
    search = search.substring(1);
  }
  if (search) {
    finalURL += `?${search}`;
  }
  return finalURL;
}
function mergeHeaders(...allHeaders) {
  const finalHeaders = new Headers();
  for (const h of allHeaders) {
    if (!h || typeof h !== "object") {
      continue;
    }
    const iterator = h instanceof Headers ? h.entries() : Object.entries(h);
    for (const [k, v] of iterator) {
      if (v === null) {
        finalHeaders.delete(k);
      } else if (Array.isArray(v)) {
        for (const v2 of v) {
          finalHeaders.append(k, v2);
        }
      } else if (v !== void 0) {
        finalHeaders.set(k, v);
      }
    }
  }
  return finalHeaders;
}
function removeTrailingSlash(url) {
  if (url.endsWith("/")) {
    return url.substring(0, url.length - 1);
  }
  return url;
}

// ../../packages/public-client/src/index.ts
function createPublicClient(options = {}) {
  const { token, ...rest } = options;
  return createClient({
    baseUrl: "https://api.formyl.ai",
    ...rest,
    headers: { ...token ? { authorization: `Bearer ${token}` } : {}, ...rest.headers }
  });
}

// ../../packages/eval-core/src/errors.ts
var EXIT = { ok: 0, gate: 1, usage: 2, failed: 3, interrupted: 130 };
var UsageError = class extends Error {
  exitCode = EXIT.usage;
  name = "UsageError";
};
var FormylError = class extends Error {
  exitCode = EXIT.failed;
  name = "FormylError";
  runUrl;
};
var Interrupted = class extends FormylError {
  exitCode = EXIT.interrupted;
  name = "Interrupted";
};

// ../../packages/eval-core/src/api.ts
var RETRY_STATUSES = /* @__PURE__ */ new Set([429, 500, 502, 503, 504]);
var TRIES = 6;
var MAX_WAIT_MS = 6e4;
var ApiError = class extends FormylError {
  status;
  body;
  constructor(message2, status, body) {
    super(message2);
    this.status = status;
    this.body = body;
  }
  get code() {
    const error = this.body?.error;
    return typeof error === "string" ? error : void 0;
  }
};
function retryAfterMs(response) {
  const value = response.headers.get("retry-after");
  if (!value || !/^\d+$/.test(value.trim())) return void 0;
  return Math.min(Number(value) * 1e3, MAX_WAIT_MS);
}
function describeRefusal(what, status, body) {
  const code = body?.error;
  const text = typeof body === "string" ? body : JSON.stringify(body ?? null);
  const detail = text.length > 1e3 ? `${text.slice(0, 1e3)}\u2026` : text;
  if (status === 401)
    return `${what}: FORMYL_API_KEY was refused (401 ${code ?? "unauthorized"}). Check the key, and that FORMYL_API_URL is the API it was made for.`;
  if (status === 403 && code === "forbidden_scope")
    return `${what}: the API key lacks a scope this needs (403 forbidden_scope). formyl eval, formyl upload and evaluate() need a key with the read and write scopes.`;
  if (status === 403 && code === "forbidden_project")
    return `${what}: the API key is limited to another project (403 forbidden_project).`;
  return `${what}: ${status} ${detail}`;
}
function createApi(options) {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const sleep = options.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const client = createPublicClient({
    baseUrl,
    token: options.apiKey,
    // Bound late, so a replacement of globalThis.fetch is used.
    fetch: options.fetch ?? ((input2) => globalThis.fetch(input2))
  });
  const pause = (ms, signal) => new Promise((resolve2) => {
    if (signal?.aborted) return resolve2();
    let timer;
    const done = () => {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve2();
    };
    signal?.addEventListener("abort", done, { once: true });
    if (options.sleep) void options.sleep(ms).then(done);
    else timer = setTimeout(done, ms);
  });
  async function send(what, call, opts) {
    const stopped = () => {
      if (opts.signal?.aborted) throw new Interrupted(`${what}: interrupted`);
    };
    for (let attempt = 1; ; attempt++) {
      stopped();
      let sent;
      try {
        sent = await call();
      } catch (error) {
        stopped();
        const cause = error.cause?.message;
        const reason = [error.message, cause].filter(Boolean).join(": ");
        if (opts.retry && attempt < TRIES) {
          await pause(Math.min(1e3 * 2 ** (attempt - 1), MAX_WAIT_MS), opts.signal);
          continue;
        }
        throw new FormylError(`${what}: couldn't reach ${baseUrl} (${reason})`);
      }
      const { response } = sent;
      const body = response.ok ? sent.data : sent.error;
      if (response.ok || opts.pass?.includes(response.status)) return { status: response.status, body, response };
      if (opts.retry && RETRY_STATUSES.has(response.status) && attempt < TRIES) {
        await pause(retryAfterMs(response) ?? Math.min(1e3 * 2 ** (attempt - 1), MAX_WAIT_MS), opts.signal);
        continue;
      }
      throw new ApiError(describeRefusal(what, response.status, body), response.status, body);
    }
  }
  const read = async (what, call) => (await send(what, call, { retry: true })).body;
  return {
    baseUrl,
    client,
    send,
    sleep,
    pause,
    /**
     * The workspace's public ID (getMe), which the console's links carry (`?w=<publicId>`) to open in that workspace;
     * null when it can't be read. Asked once, for at most 10 s, never again: a link is printed without it rather than
     * wait or fail.
     */
    workspacePublicId: async () => {
      try {
        const signal = AbortSignal.timeout(1e4);
        const r = await send("reading the workspace", () => client.GET("/v1/me", { signal }), { retry: false });
        const id = r.body?.workspace?.publicId;
        return typeof id === "string" && id !== "" ? id : null;
      } catch {
        return null;
      }
    },
    listDatasets: (project) => read(
      "listing the datasets",
      () => client.GET("/v1/datasets", { params: { query: { project } } })
    ),
    listCases: (datasetId, version, cursor) => read(
      "reading the cases",
      () => client.GET("/v1/datasets/{datasetId}/versions/{version}/cases", {
        params: { path: { datasetId, version }, query: { limit: 1e3, ...cursor ? { cursor } : {} } }
      })
    ),
    /** With `archived`, archived scorers are listed too (public-api 1.14.0; an older api lists them all anyway). */
    listScorers: (project, name, cursor, archived = false) => read(
      "listing the scorers",
      () => client.GET("/v1/scorers", {
        params: {
          query: {
            project,
            limit: 1e3,
            ...name ? { name } : {},
            ...archived ? { archived: true } : {},
            ...cursor ? { cursor } : {}
          }
        }
      })
    ),
    /** Never sent twice: a second createRun after a lost answer would make a second run. */
    createRun: async (body) => (await send("making the run", () => client.POST("/v1/runs", { body }), { retry: false })).body,
    getRun: (runId) => read(
      "reading the run",
      () => client.GET("/v1/runs/{runId}", { params: { path: { runId } } })
    ),
    listRuns: (query) => read(
      "listing the runs",
      () => client.GET("/v1/runs", { params: { query: { ...query, limit: 50 } } })
    ),
    listOutputs: (runId, cursor) => read(
      "reading the run's outputs",
      () => client.GET("/v1/runs/{runId}/outputs", {
        params: { path: { runId }, query: { limit: 1e3, ...cursor ? { cursor } : {} } }
      })
    ),
    listScores: (runId, scorer, cursor) => read(
      "reading the run's scores",
      () => client.GET("/v1/runs/{runId}/scores", {
        params: { path: { runId }, query: { scorer, limit: 1e3, ...cursor ? { cursor } : {} } }
      })
    ),
    /** Reserving again answers the same IDs, so it is safe to repeat. */
    createOutputs: (runId, outputs) => read(
      "reserving outputs",
      () => client.POST("/v1/runs/{runId}/outputs", { params: { path: { runId } }, body: { outputs } })
    ),
    /** Sent again with the same body and key after a lost answer: an output is completed once. */
    completeOutputs: (runId, outputs, key) => read(
      "completing outputs",
      () => client.PUT("/v1/runs/{runId}/outputs", {
        params: { path: { runId }, header: { "Idempotency-Key": key } },
        body: { outputs }
      })
    ),
    /** Sent again with the same body and key after a lost answer: a score is recorded once. */
    uploadScores: (runId, scores, key) => read(
      "uploading scores",
      () => client.POST("/v1/runs/{runId}/scores", {
        params: { path: { runId }, header: { "Idempotency-Key": key } },
        body: { scores }
      })
    ),
    /** The same status again changes nothing, so it is safe to repeat. */
    finishRun: (runId, status) => read(
      "finishing the run",
      () => client.POST("/v1/runs/{runId}/finish", { params: { path: { runId } }, body: { status } })
    )
  };
}
async function* paged(page, items) {
  let cursor = null;
  do {
    const answer = await page(cursor);
    for (const item of items(answer)) yield item;
    cursor = answer.nextCursor;
  } while (cursor);
}

// ../../packages/stats/src/rng.ts
var TWO_32 = 4294967296;
var TWO_NEG_32 = 1 / TWO_32;
var MAX_INDEX_RANGE = 2 ** 21;

// ../../packages/stats/src/rule.ts
var MIN_CASES = 10;
var SIGNIFICANCE = 0.05;

// ../../packages/eval-core/src/engine.ts
import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

// ../../packages/eval-core/src/values.ts
var OUTPUT_LIMIT_BYTES = 262144;
var REASON_LIMIT_BYTES = 16384;
var LABEL_LIMIT_CHARS = 200;
function holdsNonFinite(value) {
  const stack = [value];
  while (stack.length > 0) {
    const v = stack.pop();
    if (typeof v === "number") {
      if (!Number.isFinite(v)) return true;
    } else if (Array.isArray(v)) stack.push(...v);
    else if (v !== null && typeof v === "object") stack.push(...Object.values(v));
  }
  return false;
}
var LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
var MAX_DEPTH = 1e3;
function textProblem(text) {
  if (text.includes("\0")) return "a NUL character (U+0000)";
  if (LONE_SURROGATE.test(text)) return "a lone surrogate (half of a UTF-16 pair)";
  return null;
}
function unstorable(value) {
  const stack = [[value, 0]];
  while (stack.length > 0) {
    const [v, depth] = stack.pop();
    if (typeof v === "string") {
      const p = textProblem(v);
      if (p) return p;
      continue;
    }
    if (v === null || typeof v !== "object") continue;
    if (depth >= MAX_DEPTH) return `nesting deeper than ${MAX_DEPTH} levels`;
    if (Array.isArray(v)) {
      for (const x of v) stack.push([x, depth + 1]);
      continue;
    }
    for (const [k, x] of Object.entries(v)) {
      const p = textProblem(k);
      if (p) return `${p} in a key`;
      if (k === "__proto__") return 'a "__proto__" key';
      if (k === "constructor" && x !== null && typeof x === "object" && "prototype" in x)
        return 'a "constructor" key holding "prototype"';
      stack.push([x, depth + 1]);
    }
  }
  return null;
}
function outcomeOf(stdout) {
  const text = stdout.replace(/\r?\n$/, "");
  if (text === "") return null;
  try {
    const value = JSON.parse(text);
    return holdsNonFinite(value) ? text : value;
  } catch {
    return text;
  }
}
function outputBytes(o) {
  const outcome2 = o.outcome === null || o.outcome === void 0 ? 0 : Buffer.byteLength(JSON.stringify(o.outcome));
  return outcome2 + Buffer.byteLength(o.error ?? "") + Buffer.byteLength(JSON.stringify(o.metrics ?? {}));
}
var isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function checkMetrics(value) {
  if (!isObject(value)) return { problems: ["must hold a JSON object of numbers; left out"] };
  const metrics = {};
  const problems = [];
  for (const [name, v] of Object.entries(value)) {
    const bad = textProblem(name) ?? (name === "__proto__" ? 'the name "__proto__"' : null);
    if (bad) problems.push(`metric ${JSON.stringify(name)} has ${bad}, which formyl can't store; left out`);
    else if (typeof v === "number" && Number.isFinite(v)) metrics[name] = v;
    else problems.push(`metric ${name} is not a finite number; left out`);
  }
  return { metrics, problems };
}
function checkScore(entry, scorers) {
  const name = typeof entry.scorer === "string" ? entry.scorer : JSON.stringify(entry.scorer ?? null);
  const scorer = scorers.find((s) => s.id === entry.scorer || s.name === entry.scorer);
  const fail = (why) => ({ problem: `score for ${name}: ${why}; left out` });
  if (!scorer) return fail("the run has no upload scorer of that name or ID");
  if (scorer.kind !== "upload")
    return fail(`${scorer.name} is a ${scorer.kind} scorer, which takes no uploads (only upload scorers do)`);
  const v = entry.value;
  const shown = typeof v === "number" ? String(v) : JSON.stringify(v ?? null);
  if (scorer.valueType === "number" && !(typeof v === "number" && Number.isFinite(v)))
    return fail(`a number scorer takes a finite number, not ${shown}`);
  if (scorer.valueType === "boolean" && typeof v !== "boolean")
    return fail(`a boolean scorer takes true or false, not ${shown}`);
  if (scorer.valueType === "label" && !(typeof v === "string" && v.length > 0 && [...v].length <= LABEL_LIMIT_CHARS))
    return fail(`a label scorer takes a string of 1 to ${LABEL_LIMIT_CHARS} characters, not ${shown.slice(0, 60)}`);
  if (typeof v === "string" && textProblem(v))
    return fail(`the label holds ${textProblem(v)}, which formyl can't store`);
  const reason = entry.reason ?? null;
  if (reason !== null && (typeof reason !== "string" || Buffer.byteLength(reason) > REASON_LIMIT_BYTES))
    return fail(`reason must be a string of at most ${REASON_LIMIT_BYTES / 1024} KiB`);
  if (reason !== null && textProblem(reason))
    return fail(`the reason holds ${textProblem(reason)}, which formyl can't store`);
  return { score: { scorer: scorer.name, value: v, reason } };
}
function checkScores(value, scorers) {
  const list = Array.isArray(value) ? value : isObject(value) && !("scorer" in value) ? Object.entries(value).map(([scorer, v]) => ({ scorer, value: v })) : void 0;
  if (!list) return { problems: [] };
  const scores = [];
  const problems = [];
  for (const entry of list) {
    if (!isObject(entry)) {
      problems.push(`a score must be an object { scorer, value, reason? }, not ${JSON.stringify(entry)}; left out`);
      continue;
    }
    const checked = checkScore(entry, scorers);
    if ("problem" in checked) problems.push(checked.problem);
    else if (scores.some((s) => s.scorer === checked.score.scorer))
      problems.push(`score for ${checked.score.scorer} given twice; the first kept`);
    else scores.push(checked.score);
  }
  return { scores, problems };
}

// ../../packages/eval-core/src/engine.ts
var DEFAULT_BATCH = { outputs: 50, bytes: 4 * 1024 * 1024, ms: 2e3 };
var RESERVE_LIMIT = 2e3;
var SCORES_LIMIT = 1e4;
var ERROR_LIMIT_CHARS = 8192;
function cutText(text, max) {
  if (text.length <= max) return text;
  const cut2 = text.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(cut2) ? cut2.slice(0, -1) : cut2;
}
function completedOutput(job, o, what) {
  let { outcome: outcome2, error } = o;
  const { metrics } = o;
  const bad = outcome2 === null ? null : unstorable(outcome2);
  if (bad) {
    outcome2 = null;
    error = `${what} holds ${bad}, which formyl can't store; not kept${error ? `
${error}` : ""}`;
  }
  const base = {
    caseKey: job.caseKey,
    trial: job.trial,
    startedAt: o.startedAt.toISOString(),
    finishedAt: o.finishedAt.toISOString(),
    ...metrics ? { metrics } : {}
  };
  if (outputBytes({ outcome: outcome2, error, ...metrics ? { metrics } : {} }) > OUTPUT_LIMIT_BYTES) {
    outcome2 = null;
    error = `the outcome, its error and metrics are over ${OUTPUT_LIMIT_BYTES / 1024} KiB, api's limit for an output; not kept`;
  }
  return error === null ? { ...base, status: "ok", outcome: outcome2 } : { ...base, status: "error", outcome: outcome2, error: cutText(error, ERROR_LIMIT_CHARS) };
}
function storableText(text, what) {
  const bad = textProblem(text);
  return bad ? `(${what} not kept: it holds ${bad}, which formyl can't store)` : text;
}
var pairKey = (caseKey, trial) => `${caseKey}\0${trial}`;
async function findDataset(api, project, wanted) {
  const { datasets } = await api.listDatasets(project);
  const dataset = datasets.find((d) => d.name === wanted.name || d.id === wanted.name);
  if (!dataset) throw new UsageError(`project ${project} has no dataset named ${JSON.stringify(wanted.name)}`);
  const number = wanted.version ?? Math.max(0, ...dataset.versions.map((v) => v.number));
  const version = dataset.versions.find((v) => v.number === number);
  if (!version) throw new UsageError(`dataset ${dataset.name} has no version ${number}`);
  return { id: dataset.id, name: dataset.name, version: version.number, caseCount: version.caseCount };
}
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var JUDGE_TRIALS = { min: 1, max: 5, default: 1 };
function judgeTrialsOf(config) {
  const t = config !== null && typeof config === "object" && !Array.isArray(config) ? config.trials : void 0;
  return typeof t === "number" && Number.isInteger(t) && t >= JUDGE_TRIALS.min && t <= JUDGE_TRIALS.max ? t : JUDGE_TRIALS.default;
}
var runScorerOf = (s) => ({
  id: s.id,
  name: s.name,
  kind: s.kind,
  valueType: s.valueType,
  ...s.kind === "judge" ? { judgeTrials: judgeTrialsOf(s.config) } : {}
});
var pairwiseScorerMessage = (scorers) => `${scorers.map((s) => s.name).join(", ")}: a pairwise scorer, which judges two finished runs side by side, never one run, so a run can't be scored by it. Once this run and its baseline are finished, pair them: ` + scorers.map((s) => `formyl pairings create --baseline <runId> --candidate <runId> --scorer ${s.id}`).join("; ");
var archivedScorerMessage = (project, name, id) => `project ${project}'s scorer ${JSON.stringify(name)} is archived, so new runs can't use it. An owner can unarchive it on the console's Scorers page, or with: formyl scorers unarchive ${id}`;
async function resolveScorers(api, project, wanted) {
  const found = [];
  let all;
  const listed = (name, archived) => collect(
    paged(
      (c) => api.listScorers(project, name, c, archived),
      (a) => a.scorers
    )
  );
  for (const want of wanted) {
    let scorer;
    if (UUID.test(want)) {
      all ??= await listed(void 0, true);
      scorer = all.find((s) => s.id.toLowerCase() === want.toLowerCase());
    } else {
      scorer = (await listed(want, false)).filter((s) => !s.archivedAt).at(-1);
      if (!scorer) scorer = (await listed(want, true)).at(-1);
    }
    if (!scorer)
      throw new UsageError(
        `project ${project} has no scorer ${JSON.stringify(want)}. Make one for the scores your command writes with: formyl scorers create --project ${project} --name ${want} --kind upload --value-type number`
      );
    if (scorer.archivedAt) throw new UsageError(archivedScorerMessage(project, scorer.name, scorer.id));
    if (!found.some((s) => s.id === scorer.id)) found.push(runScorerOf(scorer));
  }
  return found;
}
async function collect(items) {
  const all = [];
  for await (const item of items) all.push(item);
  return all;
}
function defaultRunName(git3, now) {
  if (git3.commit) return `${git3.branch ?? "detached"}@${git3.commit.slice(0, 7)}`;
  return `eval ${now.toISOString().slice(0, 19).replace("T", " ")}`;
}
var runUrl = (consoleUrl, project, runId, workspace) => `${consoleUrl.replace(/\/+$/, "")}/w/${encodeURIComponent(project)}/runs/${runId}` + (workspace ? `?w=${encodeURIComponent(workspace)}` : "");
var comparisonUrl = (consoleUrl, project, baselineId, candidateIds, narrowedTo = {}, workspace) => `${consoleUrl.replace(/\/+$/, "")}/w/${encodeURIComponent(project)}/compare?baseline=${encodeURIComponent(baselineId)}&candidates=${candidateIds.map(encodeURIComponent).join(",")}` + (narrowedTo.metricsNone ? "&metrics=none" : "") + (narrowedTo.scorers ?? []).map((s) => `&scorer=${encodeURIComponent(s)}`).join("") + (workspace ? `&w=${encodeURIComponent(workspace)}` : "");
var journalPath = (cwd, runId) => join(cwd, ".formyl", "runs", `${runId}.scores.jsonl`);
function createBatcher(api, runId, limits, onFailure, journal) {
  let pending = [];
  let bytes = 0;
  let timer;
  let chain = Promise.resolve();
  let failure;
  let journaling = journal !== void 0;
  const keep = async (scores) => {
    if (!journal || !journaling || scores.length === 0) return;
    try {
      await mkdir(dirname(journal.path), { recursive: true });
      const file = await open(journal.path, "a+");
      try {
        const { size } = await file.stat();
        if (size > 0) {
          const last = Buffer.alloc(1);
          await file.read(last, 0, 1, size - 1);
          if (last[0] !== 10) await file.write("\n");
        }
        for (const x of scores) await file.write(`${JSON.stringify(x)}
`);
      } finally {
        await file.close();
      }
    } catch (e) {
      const code = e.code;
      if (code !== "EROFS" && code !== "EACCES" && code !== "EPERM") throw e;
      journaling = false;
      journal.warn(
        `can't write the score journal ${journal.path} (${code}): going on without it, so scores lost before their upload are not sent by --resume (the gate still fails on missing scores)`
      );
    }
  };
  const send = async (items) => {
    const scores = items.flatMap(
      (i) => i.scores.map((s) => ({
        caseKey: i.output.caseKey,
        trial: i.output.trial,
        scorer: s.scorer,
        value: s.value,
        ...s.reason === null ? {} : { reason: s.reason }
      }))
    );
    await keep(scores);
    await api.completeOutputs(
      runId,
      items.map((i) => i.output),
      randomUUID()
    );
    for (let i = 0; i < scores.length; i += SCORES_LIMIT)
      await api.uploadScores(runId, scores.slice(i, i + SCORES_LIMIT), randomUUID());
  };
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = void 0;
    const items = pending;
    pending = [];
    bytes = 0;
    if (items.length > 0 && !failure)
      chain = chain.then(() => failure ? void 0 : send(items)).catch((e) => {
        failure ??= e;
        onFailure(e);
      });
    return chain;
  };
  return {
    add(item) {
      pending.push(item);
      bytes += outputBytes(item.output);
      if (pending.length >= limits.outputs || bytes >= limits.bytes) void flush();
      else timer ??= setTimeout(() => void flush(), limits.ms);
    },
    /** Sends what is pending and waits for every batch; throws the first batch that failed. */
    async drain() {
      await flush();
      if (failure) throw failure;
    }
  };
}
async function missingScores(api, runId, scorers) {
  if (scorers.length === 0) return [];
  const ok = /* @__PURE__ */ new Set();
  for await (const o of paged(
    (c) => api.listOutputs(runId, c),
    (a) => a.outputs
  ))
    if (o.status === "ok") ok.add(o.id);
  const counts = [];
  for (const scorer of scorers) {
    const scored = /* @__PURE__ */ new Set();
    for await (const x of paged(
      (c) => api.listScores(runId, scorer.id, c),
      (a) => a.scores
    ))
      if (ok.has(x.outputId)) scored.add(x.outputId);
    counts.push({ scorer, ok: ok.size, missing: ok.size - scored.size });
  }
  return counts;
}
async function resendJournal(api, runId, path, completed, scorers) {
  let text;
  try {
    text = await readFile(path, "utf8");
  } catch {
    return 0;
  }
  const have = /* @__PURE__ */ new Set();
  for (const scorer of scorers.filter((x) => x.kind === "upload"))
    for await (const x of paged(
      (c) => api.listScores(runId, scorer.id, c),
      (a) => a.scores
    ))
      have.add(`${x.caseKey}\0${x.trial}\0${scorer.name}`);
  const latest = /* @__PURE__ */ new Map();
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let x;
    try {
      x = JSON.parse(line);
    } catch {
      continue;
    }
    latest.set(`${x.caseKey}\0${x.trial}\0${x.scorer}`, x);
  }
  const send = [...latest.entries()].filter(
    ([key, x]) => completed.has(pairKey(x.caseKey, x.trial)) && !have.has(key) && scorers.some((s) => s.kind === "upload" && s.name === x.scorer)
  ).map(([, x]) => x);
  for (let i = 0; i < send.length; i += SCORES_LIMIT)
    await api.uploadScores(runId, send.slice(i, i + SCORES_LIMIT), randomUUID());
  return send.length;
}
var isNamed = (s, named2) => named2.includes(s.name) || named2.some((n) => n.toLowerCase() === s.id.toLowerCase());
function refusePairwise(scorers, named2) {
  const pairwise = scorers.filter((s) => s.valueType === "preference" && isNamed(s, named2));
  if (pairwise.length > 0) throw new UsageError(pairwiseScorerMessage(pairwise));
}
async function runEvaluation(input2, deps) {
  const { api, log } = deps;
  const { project } = input2;
  let run;
  let dataset;
  let scorers;
  let before = 0;
  const completed = /* @__PURE__ */ new Set();
  if (input2.resume) {
    const detail = await api.getRun(input2.resume);
    if (input2.dataset && (input2.dataset.name !== detail.dataset.name && input2.dataset.name !== detail.dataset.id || input2.dataset.version !== void 0 && input2.dataset.version !== detail.dataset.version))
      throw new UsageError(
        `run ${detail.id} is of ${detail.dataset.name}@${detail.dataset.version}, not ${input2.dataset.name}${input2.dataset.version ? `@${input2.dataset.version}` : ""}`
      );
    if (detail.status === "finished") log(`run ${detail.name} is finished; running the outputs it is missing, if any`);
    run = detail;
    dataset = await findDataset(api, project, { name: detail.dataset.id, version: detail.dataset.version });
    const projectScorers = await collect(
      paged(
        (c) => api.listScorers(project, void 0, c, true),
        (a) => a.scorers
      )
    );
    scorers = projectScorers.filter((s) => detail.scorers.includes(s.id)).map(runScorerOf);
    const others = input2.scorers.filter((n) => !scorers.some((s) => isNamed(s, [n])));
    refusePairwise(
      others.flatMap((n) => {
        const s = projectScorers.filter((x) => isNamed(x, [n])).at(-1);
        return s ? [runScorerOf(s)] : [];
      }),
      others
    );
    deps.checkScorers?.(scorers);
    for await (const o of paged(
      (c) => api.listOutputs(detail.id, c),
      (a) => a.outputs
    ))
      if (o.status !== null) completed.add(pairKey(o.caseKey, o.trial));
    before = completed.size;
  } else {
    if (!input2.dataset) throw new UsageError("--dataset is required (or --resume <runId>)");
    dataset = await findDataset(api, project, input2.dataset);
    if (dataset.caseCount === 0)
      throw new UsageError(`${dataset.name}@${dataset.version} has no cases: add some before running it`);
    scorers = await resolveScorers(api, project, input2.scorers);
    refusePairwise(scorers, input2.scorers);
    deps.checkScorers?.(scorers);
    run = await api.createRun({
      project,
      dataset: dataset.id,
      version: dataset.version,
      name: input2.name ?? defaultRunName(deps.git, /* @__PURE__ */ new Date()),
      trials: input2.trials ?? 1,
      scorers: scorers.map((s) => s.id),
      ...input2.metadata ? { metadata: input2.metadata } : {},
      git: deps.git,
      source: deps.source
    });
  }
  const workspace = deps.workspace === void 0 ? await api.workspacePublicId() : deps.workspace;
  const url = runUrl(deps.consoleUrl, project, run.id, workspace);
  const total = dataset.caseCount * run.trials;
  log(`run ${run.name} (${run.id}) of ${dataset.name}@${dataset.version}: ${url}`);
  if (before > 0) log(`resuming: ${before} of ${total} outputs were completed before`);
  const withUrl = async (p) => {
    try {
      return await p;
    } catch (e) {
      if (e instanceof FormylError) e.runUrl ??= url;
      throw e;
    }
  };
  if (input2.resume) {
    const resent = await withUrl(resendJournal(api, run.id, journalPath(deps.cwd, run.id), completed, scorers));
    if (resent > 0) log(`sent ${resent} scores again that were kept before their upload was cut off`);
  }
  const controller2 = new AbortController();
  const stopAll = () => controller2.abort();
  deps.signal?.addEventListener("abort", stopAll, { once: true });
  let fatal;
  const journal = journalPath(deps.cwd, run.id);
  const batcher = createBatcher(
    api,
    run.id,
    deps.batch ?? DEFAULT_BATCH,
    (e) => {
      fatal ??= e;
      controller2.abort();
    },
    { path: journal, warn: log }
  );
  deps.onStart?.();
  async function* jobs() {
    for (let cursor = null, first = true; first || cursor; first = false) {
      const page = await api.listCases(dataset.id, dataset.version, cursor);
      cursor = page.nextCursor;
      const pairs = page.cases.flatMap(
        (c) => Array.from({ length: run.trials }, (_, i) => ({
          caseKey: c.key,
          trial: i + 1,
          input: c.input,
          expected: c.expected ?? null,
          metadata: c.metadata ?? {}
        })).filter((p) => !completed.has(pairKey(p.caseKey, p.trial)))
      );
      for (let i = 0; i < pairs.length; i += RESERVE_LIMIT) {
        const chunk = pairs.slice(i, i + RESERVE_LIMIT);
        const { outputs } = await api.createOutputs(
          run.id,
          chunk.map((p) => ({ caseKey: p.caseKey, trial: p.trial }))
        );
        for (const [j, p] of chunk.entries()) {
          const ref = outputs[j];
          if (!ref) throw new FormylError("reserving outputs: the answer is missing outputs");
          yield { ...p, outputId: ref.id };
        }
      }
    }
  }
  const counts = { ran: 0, ok: 0, errors: 0, before };
  const problems = [];
  let shownErrors = 0;
  let lastProgress = Date.now();
  const todo = total - before;
  const execute = async (job) => {
    const done = await deps.execute(job, { run, scorers, signal: controller2.signal });
    if (!done) return;
    for (const text of done.problems) problems.push({ caseKey: job.caseKey, trial: job.trial, text });
    const { output } = done;
    counts.ran++;
    if (output.status === "ok") counts.ok++;
    else {
      counts.errors++;
      if (shownErrors++ < 5) log(`${job.caseKey}/${job.trial}: ${(output.error ?? "").split("\n")[0]}`);
      else if (shownErrors === 6) log("(more errors are not shown here; the run has them all)");
    }
    if (Date.now() - lastProgress > 5e3 || counts.ran === todo) {
      lastProgress = Date.now();
      log(`${counts.ran} of ${todo} outputs run (${counts.errors} errors)`);
    }
    batcher.add({ output, scores: done.scores });
  };
  const iterator = jobs();
  const worker = async () => {
    while (!controller2.signal.aborted && !fatal) {
      let next;
      try {
        next = await iterator.next();
      } catch (e) {
        fatal ??= e;
        return;
      }
      if (next.done) return;
      await execute(next.value);
    }
  };
  await Promise.all(Array.from({ length: input2.concurrency }, worker));
  deps.signal?.removeEventListener("abort", stopAll);
  const interrupted = deps.signal?.aborted === true;
  const resume = deps.resumeHint(run.id);
  try {
    await batcher.drain();
  } catch (e) {
    fatal ??= e;
  }
  if (fatal) {
    const e = new FormylError(
      `${fatal.message}
The run stays running with the outputs it has (${url}). To finish it: ${resume}`
    );
    e.runUrl = url;
    throw e;
  }
  problems.sort((a, b) => a.caseKey === b.caseKey ? a.trial - b.trial : a.caseKey < b.caseKey ? -1 : 1);
  const result = {
    url,
    workspace,
    dataset,
    scorers,
    counts,
    problems: problems.map((p) => `${p.caseKey}/${p.trial}: ${p.text}`),
    interrupted
  };
  if (interrupted) {
    log(`interrupted: the run stays running with the outputs it has. To finish it: ${resume}`);
    return { ...result, run };
  }
  await deps.beforeFinish?.();
  const finished = await withUrl(api.finishRun(run.id, "finished"));
  await rm(journal, { force: true });
  if (input2.resume) {
    const named2 = scorers.filter((s) => s.kind === "upload" && isNamed(s, input2.scorers));
    for (const c of await withUrl(missingScores(api, run.id, named2)))
      if (c.missing > 0) log(`${c.scorer.name}: ${c.missing} of the run's ${c.ok} ok outputs have no score`);
  }
  return { ...result, run: finished };
}

// ../../packages/eval-core/src/git.ts
import { execFile } from "node:child_process";
import { readFile as readFile2 } from "node:fs/promises";
function git(cwd, args) {
  return new Promise((done) => {
    execFile("git", args, { cwd, timeout: 5e3 }, (error, stdout) => done(error ? null : stdout.trim() || null));
  });
}
async function gitInfo(cwd, env) {
  const commit = await git(cwd, ["rev-parse", "HEAD"]);
  const branch = await git(cwd, ["symbolic-ref", "--short", "-q", "HEAD"]) || env.GITHUB_HEAD_REF || (env.GITHUB_REF_TYPE === "branch" ? env.GITHUB_REF_NAME : void 0) || null;
  return { commit, branch };
}
async function defaultBranch(cwd, env, flag) {
  if (flag) return { branch: flag, from: "--baseline-branch" };
  const remote = await git(cwd, ["symbolic-ref", "--short", "-q", "refs/remotes/origin/HEAD"]);
  if (remote?.startsWith("origin/")) return { branch: remote.slice("origin/".length), from: "origin/HEAD" };
  if (env.GITHUB_EVENT_PATH) {
    try {
      const event = JSON.parse(await readFile2(env.GITHUB_EVENT_PATH, "utf8"));
      const branch = event.repository?.default_branch;
      if (typeof branch === "string" && branch) return { branch, from: "the GitHub event's repository.default_branch" };
    } catch {
    }
  }
  return { branch: "main", from: "the default, main" };
}

// ../../packages/eval-core/src/words.ts
var signed = (n) => n === null || n === void 0 ? "\u2013" : `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${fmt(Math.abs(n))}`;
function fmt(n) {
  if (n === 0) return "0";
  if (Math.abs(n) >= 1e3) return n.toFixed(0);
  return String(Number(n.toPrecision(3)));
}
var interval = (v) => v.low === null ? "\u2013" : `[${signed(v.low)}, ${signed(v.high)}]`;
var describeVerdict = (v) => `mean change ${signed(v.mean)}, 95% interval ${interval(v)} over ${v.n} cases, sign test p ${fmt(v.signTest.p)}`;
function verdictWord(v) {
  if (!v) return "not compared";
  if (v.kind === "within_noise") return "within noise";
  if (v.kind === "too_few") return `too few (<${MIN_CASES})`;
  return v.kind;
}

// ../../packages/eval-core/src/compare.ts
async function findBranchBaseline(api, q) {
  const { runs } = await api.listRuns({
    project: q.project,
    dataset: q.datasetId,
    version: q.version,
    branch: q.branch,
    status: "finished"
  });
  return runs.find((r) => r.id !== q.exclude) ?? null;
}
var SCORES_POLL_MS = 5e3;
var SCORED_BY_FORMYL = /* @__PURE__ */ new Set(["check", "judge"]);
function scoringShortfall(scorer, ok, scores) {
  if (scorer.kind === "judge") {
    const trials = scorer.judgeTrials ?? 1;
    const scored2 = /* @__PURE__ */ new Set();
    for (const s of scores) {
      const t = s.judgeTrial ?? 0;
      if (Number.isInteger(t) && t >= 0 && t < trials) scored2.add(`${s.outputId}\0${t}`);
    }
    return scored2.size >= ok * trials ? null : `${scorer.name} ${scored2.size} of ${ok * trials} judge trials`;
  }
  const scored = new Set(scores.map((s) => s.outputId)).size;
  return scored >= ok ? null : `${scorer.name} ${scored} of ${ok}`;
}
var scoresWaitingMessage = (short) => `waiting for formyl to score the run (${short.join(", ")})`;
var scoresTimeoutMessage = (timeoutMs, short, option = "--scores-timeout") => `formyl's scores of this run are not all in after ${timeoutMs / 1e3} s (${short.join(", ")}): not comparing without them. Compare later with formyl comparisons get, or raise ${option}.`;
async function waitForScores(api, q, log) {
  const waited = q.scorers.filter((s) => SCORED_BY_FORMYL.has(s.kind));
  if (waited.length === 0) return;
  const stopped = () => {
    if (q.signal?.aborted) throw new Interrupted("waiting for formyl's scores: interrupted");
  };
  const run = await api.getRun(q.runId);
  const ok = run.outputs.completed - run.outputs.errors;
  const deadline = Date.now() + q.timeoutMs;
  for (let logged = false; ; ) {
    stopped();
    const short = [];
    for (const s of waited) {
      const scores = [];
      for await (const score2 of paged(
        (c) => api.listScores(q.runId, s.id, c),
        (a) => a.scores
      ))
        scores.push(score2);
      const shortfall = scoringShortfall(s, ok, scores);
      if (shortfall) short.push(shortfall);
    }
    if (short.length === 0) return;
    if (Date.now() >= deadline) throw new FormylError(scoresTimeoutMessage(q.timeoutMs, short, q.timeoutName));
    if (!logged) log(scoresWaitingMessage(short));
    logged = true;
    await api.pause(SCORES_POLL_MS, q.signal);
  }
}
async function fetchComparison(api, q, log) {
  const query = { baseline: q.baseline, candidate: [q.candidate] };
  const narrowed = [];
  for (; ; ) {
    const r = await api.send(
      "comparing with the baseline",
      () => api.client.GET("/v1/comparisons", { params: { query } }),
      { retry: true, pass: [422], ...q.signal ? { signal: q.signal } : {} }
    );
    if (r.status === 200)
      return {
        comparison: r.body,
        narrowed,
        narrowedTo: {
          ...query.scorer ? { scorers: query.scorer } : {},
          ...query.metrics === "none" ? { metricsNone: true } : {}
        }
      };
    const body = r.body;
    const can = body.narrowWith ?? [];
    const tooBig = body.error === "comparison_too_large" || body.error === "too_many_metrics";
    if (tooBig && narrowed.length === 0) {
      if (can.includes("scorer") && q.named.length > 0) {
        query.scorer = q.named;
        narrowed.push(`only the scorers named with --scorer (${q.named.join(", ")})`);
      }
      if (can.includes("metrics=none")) {
        query.metrics = "none";
        narrowed.push("without the outputs' metrics (agent_error_rate stays)");
      }
      if (narrowed.length > 0) {
        log(`the comparison is over api's limit (${body.error}); asking again ${narrowed.join(", ")}`);
        continue;
      }
    }
    const what = narrowed.length > 0 ? "comparing with the baseline, narrowed" : "comparing with the baseline";
    throw new ApiError(describeRefusal(what, 422, body), 422, body);
  }
}
var isNamed2 = (s, named2) => named2.includes(s.scorer.name) || named2.some((n) => n.toLowerCase() === s.scorer.id.toLowerCase());
function gate(c, named2, opts = {}) {
  const reasons = [];
  const notes = [];
  const uncompared = (why) => {
    if (opts.allowUncompared) notes.push(`${why} (passed: ${opts.allowUncomparedName ?? "--allow-uncompared"})`);
    else reasons.push(`${why}: the gate can't judge it`);
  };
  for (const name of named2) {
    const scorers = c.scorers.filter((s) => isNamed2(s, [name]));
    const both = scorers.find((s) => s.presentIn === "both");
    const lacking = opts.missing?.find(
      (m) => m.scorer.name === name || m.scorer.id.toLowerCase() === name.toLowerCase()
    );
    if (lacking && lacking.missing > 0)
      uncompared(`${name}: ${lacking.missing} of this run's ${lacking.ok} ok outputs have no score from it`);
    if (!both) {
      const where2 = new Set(scorers.map((s) => s.presentIn));
      uncompared(
        where2.has("candidate") ? `${name} is not compared: the baseline has no scorer of this definition (a changed scorer is a new scorer)` : where2.has("baseline") ? `${name} is not compared: this run has no scorer of this definition` : `${name} is not compared: neither run has it`
      );
      continue;
    }
    const v = both.verdict;
    if (!v) {
      if (both.valueType === "label") notes.push(`${name} is a label scorer: compared by counts, with no verdict`);
      else uncompared(`${name} has no verdict`);
    } else if (v.kind === "worse") reasons.push(`${both.scorer.name} is worse: ${describeVerdict(v)}`);
    else if (v.kind === "too_few") {
      if (c.cases.matched >= MIN_CASES)
        uncompared(
          `${both.scorer.name}: too few cases to tell (${v.n} compared of ${c.cases.matched} matched; the rest lack usable scores in a run: ${both.missing} missing, ${both.errored} errored, both runs together)`
        );
      else
        notes.push(`${both.scorer.name}: too few cases to tell (${c.cases.matched} matched, fewer than ${MIN_CASES})`);
    } else if (v.kind === "within_noise") notes.push(`${both.scorer.name} is within noise: ${describeVerdict(v)}`);
  }
  const errors = c.metrics.find((m) => m.builtIn && m.metric === "agent_error_rate");
  if (!errors?.verdict) uncompared("agent_error_rate is not in the comparison");
  else if (errors.verdict.kind === "worse")
    reasons.push(`agent_error_rate is worse (the agent failed more often): ${describeVerdict(errors.verdict)}`);
  return { failed: reasons.length > 0, reasons, notes };
}
async function compareWithBaseline(api, q, log) {
  let info;
  if (q.baseline.kind === "run") {
    if (q.baseline.id === q.runId) throw new UsageError("--baseline names this run itself");
    info = { id: q.baseline.id };
  } else {
    const { branch, from } = await defaultBranch(q.cwd, q.env, q.baselineBranch);
    const found = await findBranchBaseline(api, {
      project: q.project,
      datasetId: q.dataset.id,
      version: q.dataset.version,
      branch,
      exclude: q.runId
    });
    if (!found)
      return {
        found: false,
        none: `no baseline: ${q.dataset.name}@${q.dataset.version} has no finished run on ${branch} (the default branch, from ${from})`
      };
    info = { id: found.id, branch, from };
  }
  const signal = q.signal;
  await waitForScores(
    api,
    {
      runId: q.runId,
      scorers: q.scorers,
      timeoutMs: q.scoresTimeoutMs,
      ...q.scoresTimeoutName ? { timeoutName: q.scoresTimeoutName } : {},
      ...signal ? { signal } : {}
    },
    log
  );
  const onRun = q.scorers.filter((s) => isNamed(s, q.named));
  const missing = await missingScores(api, q.runId, onRun);
  const fetched = await fetchComparison(
    api,
    { baseline: info.id, candidate: q.runId, named: q.named, ...signal ? { signal } : {} },
    log
  );
  const candidate = fetched.comparison.candidates[0];
  if (!candidate) throw new FormylError("comparing with the baseline: the answer has no candidate");
  return {
    found: true,
    baseline: info,
    comparison: fetched.comparison,
    narrowed: fetched.narrowed,
    url: comparisonUrl(q.consoleUrl, q.project, info.id, [q.runId], fetched.narrowedTo, q.workspace),
    gate: gate(candidate, q.named, {
      missing,
      ...q.allowUncompared ? { allowUncompared: true } : {},
      ...q.allowUncomparedName ? { allowUncomparedName: q.allowUncomparedName } : {}
    })
  };
}

// ../cli/src/files.ts
import { readFile as readFile3, stat } from "node:fs/promises";
var FILE_LIMIT_BYTES = 8 * 1024 * 1024;
async function readJsonFile(path) {
  let size;
  try {
    size = (await stat(path)).size;
  } catch {
    return { missing: true };
  }
  if (size > FILE_LIMIT_BYTES) return { problem: `is over ${FILE_LIMIT_BYTES / 1024 / 1024} MiB` };
  try {
    return { value: JSON.parse(await readFile3(path, "utf8")) };
  } catch {
    return { problem: "is not valid JSON" };
  }
}
async function readMetrics(path) {
  const read = await readJsonFile(path);
  if (read.missing) return { problems: [] };
  if (read.problem) return { problems: [`FORMYL_METRICS_FILE ${read.problem}; left out`] };
  const checked = checkMetrics(read.value);
  if (!checked.metrics) return { problems: ["FORMYL_METRICS_FILE must hold a JSON object of numbers; left out"] };
  return checked;
}
async function readScores(path, scorers) {
  const read = await readJsonFile(path);
  if (read.missing) return { scores: [], problems: [] };
  if (read.problem) return { scores: [], problems: [`FORMYL_SCORES_FILE ${read.problem}; left out`] };
  if (!Array.isArray(read.value))
    return {
      scores: [],
      problems: ["FORMYL_SCORES_FILE must hold a JSON array of { scorer, value, reason? }; left out"]
    };
  const checked = checkScores(read.value, scorers);
  return { scores: checked.scores ?? [], problems: checked.problems };
}

// ../cli/src/runner.ts
var LINK_KEYS = /* @__PURE__ */ new Set(["formyl.run", "formyl.output", "formyl.case_key"]);
var RESOURCE_VALUE_LIMIT = 255;
var STDERR_TAIL_BYTES = 4096;
var KILL_GRACE_MS = 5e3;
var DRAIN_MS = 2e3;
var MAX_DURATION_MS = 24 * 36e5;
function badEntry(entry) {
  const parts = entry.split("=");
  if (parts.length !== 2) return "not one key=value";
  const [key, value] = parts.map((p) => p.trim());
  if (key === "") return "an empty key";
  try {
    if (decodeURIComponent(key).length > RESOURCE_VALUE_LIMIT || decodeURIComponent(value).length > RESOURCE_VALUE_LIMIT)
      return `longer than ${RESOURCE_VALUE_LIMIT} characters`;
  } catch {
    return "a bad percent-encoding";
  }
  return null;
}
var entriesOf = (existing) => (existing ?? "").split(",").map((s) => s.trim()).filter((s) => s !== "");
function badResourceAttributes(existing) {
  return entriesOf(existing).flatMap((e) => {
    const why = badEntry(e);
    return why ? [`${e.length > 60 ? `${e.slice(0, 60)}\u2026` : e} (${why})`] : [];
  });
}
function resourceAttributes(existing, link) {
  const kept = entriesOf(existing).filter(
    (e) => badEntry(e) === null && !LINK_KEYS.has(decodeURIComponent((e.split("=")[0] ?? "").trim()))
  );
  const added = [`formyl.run=${encodeURIComponent(link.run)}`, `formyl.output=${encodeURIComponent(link.output)}`];
  if (link.caseKey.length <= RESOURCE_VALUE_LIMIT) added.push(`formyl.case_key=${encodeURIComponent(link.caseKey)}`);
  return [...kept, ...added].join(",");
}
function parseDuration(text) {
  const m = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h)?$/.exec(text.trim());
  if (!m) throw new UsageError(`${JSON.stringify(text)} is not a duration (300s, 5m, 1500ms)`);
  const n = Number(m[1]);
  const ms = n * { ms: 1, s: 1e3, m: 6e4, h: 36e5 }[m[2] ?? "s"];
  if (ms <= 0) throw new UsageError("a duration must be more than zero");
  if (ms > MAX_DURATION_MS)
    throw new UsageError(`${JSON.stringify(text)} is over 24 hours, the longest a duration may be`);
  return ms;
}
async function checkCommand(command, env, cwd) {
  const [file] = command;
  if (!file) throw new UsageError("give the command to run after --, e.g. formyl eval ... -- node agent.ts");
  if (command.length === 1 || process.platform === "win32") return;
  const runnable = async (path) => {
    try {
      await access(path, constants.X_OK);
      return true;
    } catch {
      return false;
    }
  };
  if (file.includes("/")) {
    if (await runnable(resolve(cwd, file))) return;
    throw new UsageError(`${file}: not found, or not executable`);
  }
  for (const dir of (env.PATH ?? "").split(delimiter)) if (dir && await runnable(join2(dir, file))) return;
  throw new UsageError(`${file}: no such command on PATH`);
}
var groups = /* @__PURE__ */ new Map();
function groupAlive(pgid) {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
}
function pruneGroups() {
  if (process.platform === "win32") return;
  for (const pgid of groups.keys()) if (!groupAlive(pgid)) groups.delete(pgid);
}
function killTree(child, signal) {
  try {
    if (process.platform !== "win32" && child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch (e) {
    if (e.code !== "ESRCH")
      try {
        child.kill(signal);
      } catch {
      }
  }
}
function killAllCommands() {
  pruneGroups();
  for (const child of groups.values()) killTree(child, "SIGKILL");
}
function runCommand(command, opts) {
  const startedAt = /* @__PURE__ */ new Date();
  if (opts.signal?.aborted)
    return Promise.resolve({
      stdout: "",
      stdoutOver: false,
      stderrTail: "",
      exitCode: null,
      signal: null,
      timedOut: false,
      interrupted: true,
      startedAt,
      finishedAt: startedAt
    });
  return new Promise((done) => {
    const [file, ...args] = command;
    const child = spawn(file, args, {
      cwd: opts.cwd,
      env: opts.env,
      shell: command.length === 1,
      detached: process.platform !== "win32",
      stdio: ["pipe", "pipe", "pipe"]
    });
    if (child.pid) groups.set(child.pid, child);
    const out = [];
    let outBytes = 0;
    let stdoutOver = false;
    let err = Buffer.alloc(0);
    let timedOut = false;
    let interrupted = false;
    let spawnError;
    let exited;
    let finished = false;
    child.stdout.on("data", (c) => {
      if (stdoutOver) return;
      outBytes += c.length;
      if (outBytes > OUTPUT_LIMIT_BYTES) stdoutOver = true;
      else out.push(c);
    });
    child.stderr.on("data", (c) => {
      err = Buffer.concat([err, c]);
      if (err.length > STDERR_TAIL_BYTES * 2) err = err.subarray(err.length - STDERR_TAIL_BYTES);
    });
    child.stdin.on("error", () => {
    });
    child.stdin.end(JSON.stringify(opts.input ?? null));
    const stop = () => {
      killTree(child, "SIGTERM");
      setTimeout(() => {
        if (process.platform === "win32" || child.pid && groupAlive(child.pid)) killTree(child, "SIGKILL");
      }, KILL_GRACE_MS).unref();
    };
    const timer = setTimeout(() => {
      timedOut = true;
      stop();
    }, opts.timeoutMs);
    const onAbort = () => {
      interrupted = true;
      stop();
    };
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    const finish = () => {
      if (finished) return;
      finished = true;
      pruneGroups();
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onAbort);
      child.stdout.destroy();
      child.stderr.destroy();
      const tail = err.length > STDERR_TAIL_BYTES ? err.subarray(err.length - STDERR_TAIL_BYTES) : err;
      done({
        stdout: Buffer.concat(out).toString("utf8"),
        stdoutOver,
        stderrTail: tail.toString("utf8"),
        exitCode: exited?.code ?? null,
        signal: exited?.signal ?? null,
        timedOut,
        interrupted,
        ...spawnError ? { spawnError } : {},
        startedAt,
        finishedAt: /* @__PURE__ */ new Date()
      });
    };
    child.on("error", (e) => {
      spawnError = e.message;
      finish();
    });
    child.on("exit", (code, signal) => {
      exited = { code, signal };
      setTimeout(finish, DRAIN_MS).unref();
    });
    child.on("close", finish);
  });
}
function outputOf(job, r, metrics, timeoutMs) {
  const stderr = storableText(r.stderrTail.trimEnd(), "stderr");
  const withStderr = (head) => stderr ? `${head}
${stderr}` : head;
  let error = null;
  if (r.spawnError) error = `couldn't start the command: ${r.spawnError}`;
  else if (r.timedOut) error = withStderr(`timed out after ${timeoutMs / 1e3} s`);
  else if (r.exitCode !== 0)
    error = withStderr(r.exitCode === null ? `killed by ${r.signal ?? "a signal"}` : `exit code ${r.exitCode}`);
  const outcome2 = r.stdoutOver ? null : outcomeOf(r.stdout);
  if (r.stdoutOver) error = `stdout is over ${OUTPUT_LIMIT_BYTES / 1024} KiB, api's limit for an outcome; not kept`;
  return completedOutput(job, { outcome: outcome2, error, metrics, startedAt: r.startedAt, finishedAt: r.finishedAt }, "stdout");
}
async function runEval(input2, deps) {
  if (input2.concurrency < 1) throw new UsageError("--concurrency must be at least 1");
  await checkCommand(input2.command, deps.env, deps.cwd);
  const { command, timeoutMs, ...engineInput } = input2;
  return runEvaluation(engineInput, {
    api: deps.api,
    cwd: deps.cwd,
    git: deps.git,
    consoleUrl: deps.consoleUrl,
    ...deps.workspace !== void 0 ? { workspace: deps.workspace } : {},
    log: deps.log,
    ...deps.signal ? { signal: deps.signal } : {},
    ...deps.batch ? { batch: deps.batch } : {},
    source: /^(true|1)$/i.test(deps.env.CI ?? "") ? "ci" : "cli",
    resumeHint: (runId) => `formyl eval --project ${input2.project} --resume ${runId} -- ${command.join(" ")}`,
    onStart: () => {
      const bad = badResourceAttributes(deps.env.OTEL_RESOURCE_ATTRIBUTES);
      if (bad.length > 0)
        deps.log(
          `OTEL_RESOURCE_ATTRIBUTES: leaving out ${bad.join(", ")}: an OpenTelemetry SDK would drop the whole list, formyl's link with it`
        );
    },
    execute: async (job, { run, scorers, signal }) => {
      const dir = await mkdtemp(join2(tmpdir(), "formyl-"));
      try {
        const metricsFile = join2(dir, "metrics.json");
        const scoresFile = join2(dir, "scores.json");
        const env = {
          ...deps.env,
          FORMYL_RUN: run.id,
          FORMYL_OUTPUT: job.outputId,
          FORMYL_CASE_KEY: job.caseKey,
          FORMYL_TRIAL: String(job.trial),
          FORMYL_METRICS_FILE: metricsFile,
          FORMYL_SCORES_FILE: scoresFile,
          OTEL_RESOURCE_ATTRIBUTES: resourceAttributes(deps.env.OTEL_RESOURCE_ATTRIBUTES, {
            run: run.id,
            output: job.outputId,
            caseKey: job.caseKey
          })
        };
        const r = await runCommand(command, { input: job.input, env, cwd: deps.cwd, timeoutMs, signal });
        if (r.interrupted) return null;
        const m = await readMetrics(metricsFile);
        const s = await readScores(scoresFile, scorers);
        return {
          output: outputOf(job, r, m.metrics, timeoutMs),
          scores: s.scores,
          problems: [...m.problems, ...s.problems]
        };
      } finally {
        await rm2(dir, { recursive: true, force: true });
      }
    }
  });
}

// src/action.ts
import { execFile as execFile2, spawn as spawn2 } from "node:child_process";
import { mkdtemp as mkdtemp2, rm as rm3 } from "node:fs/promises";
import { tmpdir as tmpdir2 } from "node:os";
import { join as join3 } from "node:path";

// src/github.ts
import { readFile as readFile4 } from "node:fs/promises";
async function readEvent(env) {
  const name = env.GITHUB_EVENT_NAME ?? "";
  const repository = env.GITHUB_REPOSITORY ?? "";
  let payload = {};
  if (env.GITHUB_EVENT_PATH)
    try {
      payload = JSON.parse(await readFile4(env.GITHUB_EVENT_PATH, "utf8"));
    } catch (e) {
      throw new UsageError(`can't read the GitHub event (GITHUB_EVENT_PATH): ${e.message}`);
    }
  const pr = payload.pull_request;
  const defaultBranch2 = payload.repository?.default_branch;
  const base = { name, repository, defaultBranch: typeof defaultBranch2 === "string" ? defaultBranch2 : null };
  if (!pr || typeof pr.number !== "number") return base;
  const headRepo = pr.head?.repo?.full_name;
  const baseRepo = pr.base?.repo?.full_name;
  const text = (v) => typeof v === "string" ? v : "";
  return {
    ...base,
    pr: {
      number: pr.number,
      baseSha: text(pr.base?.sha),
      baseRef: text(pr.base?.ref),
      headSha: text(pr.head?.sha),
      headRef: text(pr.head?.ref),
      headRepo: typeof headRepo === "string" ? headRepo : null,
      baseRepo: typeof baseRepo === "string" ? baseRepo : repository
    }
  };
}
var fromFork = (pr) => pr.headRepo === null || pr.headRepo !== pr.baseRepo;
var commentMarker = (project, dataset) => `<!-- formyl-eval:${encodeURIComponent(project)}/${encodeURIComponent(dataset)} -->`;
var ACTIONS_BOT = "github-actions[bot]";
function createGithub(options) {
  const base = options.apiUrl.replace(/\/+$/, "");
  const doFetch = options.fetch ?? ((input2, init) => globalThis.fetch(input2, init));
  async function call(method, url, body) {
    for (let attempt = 1; ; attempt++) {
      let res;
      try {
        res = await doFetch(url, {
          method,
          headers: {
            accept: "application/vnd.github+json",
            authorization: `Bearer ${options.token}`,
            "x-github-api-version": "2022-11-28",
            "user-agent": `formyl-eval-action/${options.version}`,
            ...body === void 0 ? {} : { "content-type": "application/json" }
          },
          ...body === void 0 ? {} : { body: JSON.stringify(body) }
        });
      } catch (e) {
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 1e3 * attempt));
          continue;
        }
        throw new Error(`${method} ${new URL(url).pathname}: couldn't reach ${base} (${e.message})`);
      }
      if (res.status >= 500 && attempt < 3) {
        await new Promise((r) => setTimeout(r, 1e3 * attempt));
        continue;
      }
      const text = await res.text();
      if (!res.ok) {
        const detail = text.length > 300 ? `${text.slice(0, 300)}\u2026` : text;
        throw new Error(`${method} ${new URL(url).pathname}: ${res.status} ${detail}`);
      }
      return { body: text ? JSON.parse(text) : null, link: res.headers.get("link") };
    }
  }
  const issue = (n) => `${base}/repos/${options.repository}/issues/${n}`;
  async function author() {
    try {
      const me = (await call("GET", `${base}/user`)).body;
      if (typeof me.login === "string" && me.login) return me.login;
    } catch (e) {
      if (!/: (401|403) /.test(e.message)) throw e;
    }
    return ACTIONS_BOT;
  }
  return {
    /**
     * The pull request's comment by this token's author that starts with `marker`, made or edited to `body`. A comment
     * by anyone else is never taken, whatever it starts with: posting the marker can't hijack or hide the Action's.
     * `author` is who the comment ended up written by, `expected` whom the Action looked for (they differ for a GitHub
     * App's installation token, whose comments are its own bot's).
     */
    async upsertComment(pr, marker, body) {
      const expected = await author();
      let url = `${issue(pr)}/comments?per_page=100`;
      let found;
      while (url && !found) {
        const page = await call("GET", url);
        found = page.body.find(
          (c2) => c2.user?.login === expected && typeof c2.body === "string" && c2.body.startsWith(`${marker}
`)
        );
        const next = /<([^>]+)>;\s*rel="next"/.exec(page.link ?? "")?.[1] ?? null;
        url = next?.startsWith(`${base}/`) ? next : null;
      }
      if (found) {
        const answer2 = await call("PATCH", `${base}/repos/${options.repository}/issues/comments/${found.id}`, { body });
        const c2 = answer2.body;
        return { action: "updated", url: c2.html_url ?? "", author: c2.user?.login ?? expected, expected };
      }
      const answer = await call("POST", `${issue(pr)}/comments`, { body });
      const c = answer.body;
      return { action: "created", url: c.html_url ?? "", author: c.user?.login ?? expected, expected };
    }
  };
}

// ../cli/src/commands/eval.ts
function parseDataset(value) {
  const at = value.lastIndexOf("@");
  if (at <= 0) return { name: value };
  const version = value.slice(at + 1);
  if (!/^[1-9]\d*$/.test(version))
    throw new UsageError(`--dataset takes <name>[@<version>], the version a number: not ${JSON.stringify(value)}`);
  return { name: value.slice(0, at), version: Number(version) };
}

// src/inputs.ts
var input = (env, name) => (env[`INPUT_${name.replace(/ /g, "_").toUpperCase()}`] ?? "").trim();
function bool(env, name) {
  const value = input(env, name);
  if (["true", "True", "TRUE"].includes(value)) return true;
  if (["false", "False", "FALSE", ""].includes(value)) return false;
  throw new UsageError(`${name} takes true or false, not ${JSON.stringify(value)}`);
}
function whole(env, name, fallback) {
  const value = input(env, name);
  if (value === "") return fallback;
  if (!/^[1-9]\d*$/.test(value))
    throw new UsageError(`${name} takes a whole number of at least 1, not ${JSON.stringify(value)}`);
  return Number(value);
}
function required(env, name) {
  const value = input(env, name);
  if (!value) throw new UsageError(`${name} is required`);
  return value;
}
function readInputs(env) {
  const project = required(env, "project");
  const datasetText = required(env, "dataset");
  let dataset;
  try {
    dataset = parseDataset(datasetText);
  } catch {
    throw new UsageError(`dataset takes <name>[@<version>], the version a number: not ${JSON.stringify(datasetText)}`);
  }
  const command = env.INPUT_COMMAND ?? "";
  if (command.trim() === "") throw new UsageError("command is required: the command that runs your agent on one case");
  const baseline = input(env, "baseline") || "main";
  if (baseline !== "main" && baseline !== "rerun")
    throw new UsageError(`baseline takes main or rerun, not ${JSON.stringify(baseline)}`);
  const scorers = input(env, "scorers").split(/[\n,]/).map((s) => s.trim()).filter((s) => s !== "");
  const duration = (name, fallback) => {
    try {
      return parseDuration(input(env, name) || fallback);
    } catch (e) {
      throw new UsageError(`${name}: ${e.message}`);
    }
  };
  const inputs = {
    project,
    dataset,
    datasetText,
    command,
    // A key on the step's environment works too; the input wins.
    apiKey: input(env, "api-key") || (env.FORMYL_API_KEY ?? "").trim(),
    scorers,
    trials: whole(env, "trials", 1),
    baseline,
    requireBaseline: bool(env, "require-baseline"),
    allowUncompared: bool(env, "allow-uncompared"),
    baseSetup: env["INPUT_BASE-SETUP"] ?? "",
    concurrency: whole(env, "concurrency", 4),
    timeoutMs: duration("timeout", "300s"),
    scoresTimeoutMs: duration("scores-timeout", "10m"),
    githubToken: input(env, "github-token"),
    githubApiUrl: input(env, "github-api-url") || env.GITHUB_API_URL || "https://api.github.com"
  };
  try {
    new URL(inputs.githubApiUrl);
  } catch {
    throw new UsageError(`github-api-url is not a URL: ${JSON.stringify(inputs.githubApiUrl)}`);
  }
  return inputs;
}
var runName = (pr) => pr === void 0 ? void 0 : `pr-${pr}`;

// src/markdown.ts
var COMMENT_LIMIT = 65536;
var DAY_MS = 864e5;
var STALE_DAYS = 7;
var CELL_CHARS = 100;
var ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "@": "@&#8203;",
  "#": "#&#8203;"
};
function md(text) {
  return text.replace(/\r\n|[\r\n]|[&<>@#]|[\\`*_[\]()+\-.!|~:$]/g, (c) => {
    if (c === "\r\n" || c === "\r" || c === "\n") return " ";
    return ENTITIES[c] ?? `\\${c}`;
  });
}
function html(text) {
  return text.replace(
    /\r\n|[\r\n]|[&<>"@#]/g,
    (c) => c === "\r\n" || c === "\r" || c === "\n" ? " " : ENTITIES[c] ?? c
  );
}
function cut(text, max) {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  return `${/[\uD800-\uDBFF]$/.test(head) ? head.slice(0, -1) : head}\u2026`;
}
function ago(ms) {
  const minutes = Math.max(0, Math.floor(ms / 6e4));
  if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  return `${Math.floor(hours / 24)} days ago`;
}
function staleWarning(finishedAt, now) {
  if (!finishedAt) return null;
  const ms = now.getTime() - new Date(finishedAt).getTime();
  if (ms <= STALE_DAYS * DAY_MS) return null;
  return `the baseline is ${Math.floor(ms / DAY_MS)} days old, over ${STALE_DAYS}: the default branch may have changed a lot since. Run the eval on pushes to it (or on a schedule) to keep a fresh baseline, or use baseline: rerun.`;
}
var ALL = { cases: Number.POSITIVE_INFINITY, rows: Number.POSITIVE_INFINITY, notes: Number.POSITIVE_INFINITY };
var TRIES2 = [
  ALL,
  { ...ALL, cases: 5 },
  { ...ALL, cases: 2 },
  { ...ALL, cases: 0 },
  ...[200, 50, 10, 0].map((rows) => ({ ...ALL, cases: 0, rows })),
  ...[20, 5, 0].map((notes) => ({ cases: 0, rows: 0, notes }))
];
function renderComment(r, limit = COMMENT_LIMIT) {
  let text = "";
  for (const limits of TRIES2) {
    text = render(r, limits);
    if (text.length <= limit) return text;
  }
  const tail = `

\u2026cut here to fit GitHub's limit for a comment: the run's page has all of it.
`;
  return cut(text, limit - tail.length - 1) + tail;
}
var STATUS = { passed: "PASSED", failed: "FAILED", error: "ERROR: the eval did not finish" };
function render(r, limits) {
  const out = [r.marker];
  const cutShort = limits !== ALL;
  out.push(`### formyl eval of ${md(r.dataset)}: ${STATUS[r.status]}`, "");
  if (r.reasons.length > 0) {
    out.push(r.status === "error" ? "**What stopped it:**" : "**The check fails:**");
    for (const reason of r.reasons) out.push(`- ${md(reason)}`);
    out.push("");
  }
  const runLink = r.run ? `[${md(r.run.name)}](${r.run.url})` : null;
  const head = r.head ? ` at ${md(r.head.slice(0, 7))}` : "";
  const c = r.compared?.comparison.candidates[0];
  if (r.compared && c) {
    const b = r.compared.comparison.baseline;
    const git3 = b.git.branch || b.git.commit ? `, ${b.git.branch ? `${md(b.git.branch)} ` : ""}${md((b.git.commit ?? "?").slice(0, 7))}` : "";
    const finished = b.finishedAt ? `, finished ${b.finishedAt.slice(0, 16).replace("T", " ")} UTC, ${ago(r.now.getTime() - new Date(b.finishedAt).getTime())}` : ", not finished";
    out.push(
      `This run: ${runLink ?? md(c.run.name)}${head} \xB7 Baseline: [${r.compared.baselineLabel ?? md(b.name)}](${r.compared.baselineUrl})${git3}${finished} \xB7 [The comparison](${r.compared.comparisonUrl})`,
      ""
    );
  } else if (runLink) out.push(`This run: ${runLink}${head}`, "");
  for (const w of r.warnings) out.push(`> **Warning:** ${md(w)}`, "");
  if (r.noBaseline) {
    const why = r.noBaseline.replace(/^no baseline: /, "");
    out.push(`**No baseline:** ${md(why)}. Nothing was compared.`, "");
  }
  if (cutShort)
    out.push(
      "_Some of the comparison is left out to fit GitHub's limit for a comment (65,536 characters): the run's page has all of it._",
      ""
    );
  if (r.compared && c) {
    out.push(
      `${c.cases.matched} cases matched, ${c.cases.onlyBaseline} only in the baseline, ${c.cases.onlyCandidate} only in this run. Agent errors: ${c.agentErrors.baseline} in the baseline, ${c.agentErrors.candidate} in this run.`
    );
    if (c.unfinished) out.push("Unfinished: a run lacks some outputs, so this compares only the cases both have.");
    if (r.compared.narrowed.length > 0)
      out.push(`Narrowed to fit formyl's limits: ${md(r.compared.narrowed.join("; "))}.`);
    out.push("", ...table(c, r.compared.named, limits.rows), "");
    for (const s of c.scorers.filter((x) => x.labels))
      out.push(
        `${md(s.scorer.name)} (labels, baseline \u2192 this run): ${Object.entries(s.labels ?? {}).map(([label, [inBase, inThis]]) => `${md(label)} ${inBase} \u2192 ${inThis}`).join(", ")}`,
        ""
      );
  }
  const notes = r.notes.slice(0, limits.notes);
  if (notes.length > 0) {
    out.push("**Notes:**");
    for (const n of notes) out.push(`- ${md(n)}`);
    if (r.notes.length > notes.length) out.push(`- \u2026and ${r.notes.length - notes.length} more (left out to fit)`);
    out.push("");
  }
  if (r.compared && c) {
    for (const t of r.compared.cases) {
      if (limits.cases <= 0) break;
      out.push(...caseTable(t, limits.cases), "");
    }
    out.push(traces(c), "");
    out.push(
      `<sub>Bold rows can fail the check: the scorers named in \`scorers\`, and agent_error_rate. A verdict is better or worse when the 95% interval excludes zero and the sign test agrees at ${SIGNIFICANCE * 100}%; too few below ${MIN_CASES} cases. Change is this run minus the baseline.</sub>`
    );
  }
  return `${out.join("\n").trimEnd()}
`;
}
var named = (s, names) => isNamed({ ...s.scorer, valueType: s.valueType }, names);
var cells = (v) => v ? [
  signed(v.mean),
  interval(v),
  String(v.n),
  `${v.signTest.positive}/${v.signTest.negative}/${v.signTest.zero}`,
  fmt(v.signTest.p)
] : ["", "", "", "", ""];
var where = (p) => `only in ${p === "baseline" ? "the baseline" : "this run"}`;
function table(c, names, others) {
  const rows = [];
  for (const m of c.metrics) {
    const gating = m.builtIn && m.metric === "agent_error_rate";
    const v = m.verdict;
    const word = m.presentIn === "both" ? verdictWord(v) : where(m.presentIn);
    const worse = v?.kind === "worse";
    rows.push({
      keep: gating,
      worse,
      cells: [
        `${gating ? `**${md(m.metric)}**` : md(m.metric)}${m.direction === "lower_is_better" ? " (lower is better)" : ""}`,
        gating && worse ? `**${word}**` : word,
        ...cells(v),
        m.missing ? `${m.missing} missing` : ""
      ]
    });
  }
  for (const s of c.scorers) {
    const gating = named(s, names);
    const v = s.verdict;
    const word = s.presentIn !== "both" ? where(s.presentIn) : s.labels ? "counts below" : verdictWord(v);
    const worse = v?.kind === "worse";
    const left = [s.missing ? `${s.missing} missing` : "", s.errored ? `${s.errored} errored` : ""].filter(Boolean).join(", ");
    rows.push({
      keep: gating,
      worse,
      cells: [
        `${gating ? `**${md(s.scorer.name)}** (named)` : md(s.scorer.name)}${s.valueType === "label" ? " (labels)" : ""}`,
        gating && worse ? `**${word}**` : word,
        ...cells(v),
        left
      ]
    });
  }
  const optional = rows.filter((x) => !x.keep);
  const kept = new Set([...optional.filter((x) => x.worse), ...optional.filter((x) => !x.worse)].slice(0, others));
  const shown = rows.filter((x) => x.keep || kept.has(x));
  const lines = [
    "| | verdict | change | 95% interval | cases | up/down/same | p | left out |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...shown.map((x) => `| ${x.cells.join(" | ")} |`)
  ];
  if (shown.length < rows.length)
    lines.push(`| \u2026${rows.length - shown.length} more rows that can't fail the check, left out to fit | | | | | | | |`);
  return lines;
}
var score = (side) => side === null ? "not run" : side.score === null ? "\u2013" : fmt(side.score);
function outcome(side) {
  const trial = side?.trials[0];
  if (!trial) return "";
  const text = trial.status === "error" ? `error: ${trial.error ?? ""}` : JSON.stringify(trial.outcome ?? null) ?? "null";
  return md(cut(text, CELL_CHARS));
}
function caseTable(t, max) {
  const lines = [`<details><summary>${html(t.scorer)}: the cases that changed most</summary>`, ""];
  if (t.problem) lines.push(md(t.problem));
  else {
    const shown = t.cases.slice(0, max);
    lines.push(
      "| case | baseline | this run | change | this run's outcome (first trial) |",
      "| --- | --- | --- | --- | --- |",
      ...shown.map(
        (x) => `| ${md(cut(x.caseKey, CELL_CHARS))} | ${score(x.baseline)} | ${score(x.candidate)} | ${signed(x.change)} | ${outcome(x.candidate)} |`
      )
    );
    if (t.cases.length > shown.length) lines.push("", `\u2026${t.cases.length - shown.length} more left out to fit.`);
  }
  lines.push("", "</details>");
  return lines;
}
function traces(c) {
  if (c.breakdown) {
    const bd = c.breakdown;
    const row = (label, m, unit) => `${label} ${m.baseline === null ? "\u2013" : unit(m.baseline)} \u2192 ${m.candidate === null ? "\u2013" : unit(m.candidate)} (${verdictWord(m.verdict)})`;
    return `Traces (${bd.cases} cases traced in both runs): ${row("cost per case", bd.costPerCase, (n) => `$${fmt(n / 1e6)}`)}; ${row("time per case", bd.durationPerCase, (n) => `${fmt(n / 1e6)} s`)}.`;
  }
  if (!c.breakdownReason || c.breakdownReason === "no_traces")
    return "Traces: pending. Outputs are linked to their traces when the run finishes, and again 5 minutes and an hour later.";
  return `Traces: not compared (${c.breakdownReason}).`;
}

// src/version.ts
var VERSION = "0.2.0";

// src/workflow.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import { appendFileSync } from "node:fs";
var escapeData = (text) => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
function createWorkflow(env, write) {
  const command = (kind, message2) => write(`::${kind}::${escapeData(message2)}
`);
  return {
    /** A progress line (or several), each led by `formyl: `. */
    log: (text) => {
      for (const line of text.split(/\r\n|\r|\n/)) write(`formyl: ${line}
`);
    },
    /** Hides a secret's value in the job's log from here on (`::add-mask::`). */
    mask: (value) => write(`::add-mask::${escapeData(value)}
`),
    notice: (message2) => command("notice", message2),
    warning: (message2) => command("warning", message2),
    /** An error annotation; the step fails by the Action's exit code. */
    error: (message2) => command("error", message2),
    /**
     * An output, as a `name<<delimiter` block (the delimiter random, so no value can end it early). Outside a runner
     * (no GITHUB_OUTPUT) there is nowhere to put it.
     */
    output: (name, value) => {
      if (!env.GITHUB_OUTPUT) return;
      const delimiter2 = `ghadelimiter_${randomUUID2()}`;
      appendFileSync(env.GITHUB_OUTPUT, `${name}<<${delimiter2}
${value}
${delimiter2}
`);
    },
    /** Markdown appended to the job's summary. */
    summary: (markdown) => {
      if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${markdown}
`);
    }
  };
}

// src/action.ts
var DEFAULT_API_URL = "https://api.formyl.ai";
var DEFAULT_CONSOLE_URL = "https://console.formyl.ai";
var FORK_NOTICE = "no FORMYL api key: pull requests from forks can't read secrets; the eval did not run";
var TARGET_WARNING = "pull_request_target runs with the base repository\u2019s secrets and a write token: checking out and running a pull request's code there gives it both. This Action is meant for pull_request; see its README.";
var CASE_TABLES = 5;
var CASES_EACH = 10;
var PROBLEMS_SHOWN = 20;
var message = (e) => e instanceof FormylError || e instanceof UsageError ? e.message : e instanceof Error ? e.stack ?? e.message : String(e);
function commandEnv(env) {
  return Object.fromEntries(
    Object.entries(env).filter(
      ([k]) => !/^(INPUT_|ACTIONS_RUNTIME_|ACTIONS_ID_TOKEN_REQUEST_)/.test(k) && !/^ACTIONS_(CACHE|RESULTS)_URL$/.test(k)
    )
  );
}
function recordedBranch(branch, event) {
  if (!event.pr) return branch;
  if (fromFork(event.pr) || branch === event.pr.baseRef || branch === event.defaultBranch) return null;
  return branch;
}
async function runAction(io) {
  const wf = createWorkflow(io.env, io.write);
  for (const key of [input(io.env, "api-key"), (io.env.FORMYL_API_KEY ?? "").trim()]) if (key) wf.mask(key);
  const now = io.now ?? (() => /* @__PURE__ */ new Date());
  let inputs;
  let event;
  try {
    inputs = readInputs(io.env);
    event = await readEvent(io.env);
  } catch (e) {
    wf.error(message(e));
    wf.output("gate-failed", "false");
    return 1;
  }
  if (event.name === "pull_request_target") wf.warning(TARGET_WARNING);
  if (!inputs.apiKey) {
    wf.output("gate-failed", "false");
    if (event.pr && fromFork(event.pr)) {
      wf.notice(FORK_NOTICE);
      wf.summary(`### formyl eval of ${md(inputs.datasetText)}: not run

${FORK_NOTICE}
`);
      return 0;
    }
    wf.error(
      "api-key is empty: give it a formyl API key with the read and write scopes from a secret (api-key: ${{ secrets.FORMYL_API_KEY }}). Only a pull request from a fork, which gets no secrets, passes without one, the eval not run."
    );
    return 1;
  }
  const marker = commentMarker(inputs.project, inputs.datasetText);
  const report = {
    marker,
    dataset: inputs.datasetText,
    status: "passed",
    reasons: [],
    notes: [],
    warnings: [],
    now: now()
  };
  const baseUrl = io.env.FORMYL_API_URL || DEFAULT_API_URL;
  const consoleUrl = io.env.FORMYL_CONSOLE_URL || DEFAULT_CONSOLE_URL;
  let exitCode = 0;
  try {
    try {
      new URL(baseUrl);
    } catch {
      throw new UsageError(`FORMYL_API_URL is not a URL: ${JSON.stringify(baseUrl)}`);
    }
    const api = createApi({ baseUrl, apiKey: inputs.apiKey, ...io.fetch ? { fetch: io.fetch } : {} });
    exitCode = await evaluate({ io, wf, inputs, event, api, consoleUrl, report, now });
  } catch (e) {
    report.status = "error";
    report.reasons = [message(e)];
    const url = e.runUrl;
    if (url && !report.run) report.run = { name: "the run", url };
    wf.error(message(e));
    wf.output("gate-failed", "false");
    exitCode = 1;
  }
  await publish(io, wf, inputs, event, report);
  return exitCode;
}
async function evaluate(ctx) {
  const { io, wf, inputs, event, api, report } = ctx;
  const env = commandEnv(io.env);
  const signal = io.signal;
  const command = ["bash", "-c", inputs.command];
  const name = runName(event.pr?.number);
  const checkedOut = await gitInfo(io.cwd, io.env);
  const git3 = { commit: checkedOut.commit, branch: recordedBranch(checkedOut.branch, event) };
  const head = event.pr?.headSha || checkedOut.commit;
  if (head) report.head = head;
  const result = await runEval(
    {
      project: inputs.project,
      dataset: inputs.dataset,
      trials: inputs.trials,
      ...name ? { name } : {},
      scorers: inputs.scorers,
      concurrency: inputs.concurrency,
      timeoutMs: inputs.timeoutMs,
      command
    },
    {
      api,
      env,
      cwd: io.cwd,
      git: git3,
      consoleUrl: ctx.consoleUrl,
      log: wf.log,
      ...signal ? { signal } : {}
    }
  );
  report.run = { name: result.run.name, url: result.url };
  report.dataset = `${result.dataset.name}@${result.dataset.version}`;
  wf.output("run-id", result.run.id);
  wf.output("run-url", result.url);
  wf.log(`run ${result.run.name}: ${result.url}`);
  for (const p of result.problems.slice(0, PROBLEMS_SHOWN)) wf.log(`left out: ${p}`);
  if (result.problems.length > PROBLEMS_SHOWN)
    wf.log(`left out: ${result.problems.length - PROBLEMS_SHOWN} more values`);
  if (result.interrupted)
    throw new Interrupted(
      `interrupted: the run stays running with the outputs it has (${result.url}). Finish it with formyl eval --project ${inputs.project} --resume ${result.run.id} -- bash -c '<command>'`
    );
  const baseRef = event.pr?.baseRef || void 0;
  const compare = (baseline) => compareWithBaseline(
    api,
    {
      project: inputs.project,
      runId: result.run.id,
      dataset: result.dataset,
      scorers: result.scorers,
      named: inputs.scorers,
      baseline,
      ...baseRef ? { baselineBranch: baseRef } : {},
      cwd: io.cwd,
      env: io.env,
      scoresTimeoutMs: inputs.scoresTimeoutMs,
      scoresTimeoutName: "scores-timeout",
      consoleUrl: ctx.consoleUrl,
      workspace: result.workspace,
      ...inputs.allowUncompared ? { allowUncompared: true } : {},
      allowUncomparedName: "allow-uncompared",
      ...signal ? { signal } : {}
    },
    wf.log
  );
  let compared;
  let baselineLabel;
  if (inputs.baseline === "rerun") {
    if (!event.pr)
      compared = {
        found: false,
        none: `no baseline: baseline rerun runs a pull request's base commit, and this ${event.name || "job"} has no pull request`
      };
    else {
      const base = await rerunBase(ctx, result, event.pr, command);
      baselineLabel = `base of #${event.pr.number} (${base.sha.slice(0, 7)})`;
      compared = await compare({ kind: "run", id: base.runId });
    }
  } else {
    compared = await compare({ kind: "default-branch" });
    if (!compared.found && baseRef)
      compared = {
        found: false,
        none: `no baseline: ${result.dataset.name}@${result.dataset.version} has no finished run on ${baseRef} (the branch this pull request merges into)`
      };
  }
  let gate2;
  if (!compared.found) {
    report.noBaseline = compared.none;
    if (inputs.requireBaseline)
      gate2 = { failed: true, reasons: [`${compared.none}, and require-baseline asks for one`], notes: [] };
    else {
      gate2 = { failed: false, reasons: [], notes: [] };
      wf.notice(`${compared.none}. Nothing to compare; the check passes (require-baseline makes it fail).`);
    }
    wf.output("comparison-json", "");
  } else {
    gate2 = compared.gate;
    const { comparison } = compared;
    const c = comparison.candidates[0];
    report.compared = {
      comparison,
      named: inputs.scorers,
      narrowed: compared.narrowed,
      baselineUrl: runUrl(ctx.consoleUrl, inputs.project, comparison.baseline.id, result.workspace),
      comparisonUrl: compared.url,
      ...baselineLabel ? { baselineLabel } : {},
      cases: await caseTables(api, comparison.baseline.id, result.run.id, c, inputs.scorers, wf)
    };
    const stale = staleWarning(comparison.baseline.finishedAt, ctx.now());
    if (stale) report.warnings.push(stale);
    report.notes.push(...unnamedWorse(c, inputs.scorers));
    wf.output("comparison-json", JSON.stringify(comparison));
  }
  report.notes.unshift(...gate2.notes);
  report.reasons = [...gate2.reasons];
  if (result.problems.length > 0)
    report.reasons.push(`${result.problems.length} values the command wrote could not be sent (in the log)`);
  report.status = report.reasons.length > 0 ? "failed" : "passed";
  wf.output("gate-failed", String(gate2.failed));
  for (const n of report.notes) wf.notice(n);
  for (const w of report.warnings) wf.warning(w);
  for (const r of report.reasons) wf.error(r);
  return report.reasons.length > 0 ? 1 : 0;
}
function unnamedWorse(c, named2) {
  const notes = [];
  for (const s of c.scorers)
    if (s.presentIn === "both" && s.verdict?.kind === "worse" && !isNamed({ ...s.scorer, valueType: s.valueType }, named2))
      notes.push(
        `${s.scorer.name} is worse, but scorers doesn't name it, so it doesn't fail the check: ${describeVerdict(s.verdict)}`
      );
  for (const m of c.metrics)
    if (!m.builtIn && m.presentIn === "both" && m.verdict?.kind === "worse")
      notes.push(`the metric ${m.metric} is worse (a metric doesn't fail the check): ${describeVerdict(m.verdict)}`);
  return notes;
}
async function caseTables(api, baseline, candidate, c, named2, wf) {
  const scorers = c.scorers.filter(
    (s) => s.presentIn === "both" && s.verdict !== null && (s.verdict.kind === "worse" || isNamed({ ...s.scorer, valueType: s.valueType }, named2))
  ).slice(0, CASE_TABLES);
  const tables = [];
  for (const s of scorers) {
    try {
      const r = await api.send(
        "reading the cases that changed most",
        () => api.client.GET("/v1/comparisons/cases", {
          params: { query: { baseline, candidate, scorer: s.scorer.id, order: "change", limit: CASES_EACH } }
        }),
        { retry: true }
      );
      const cases = r.body.cases.filter((x) => x.change !== null && x.change !== 0);
      if (cases.length > 0) tables.push({ scorer: s.scorer.name, cases });
    } catch (e) {
      wf.log(`the cases of ${s.scorer.name} are not shown: ${message(e)}`);
      tables.push({ scorer: s.scorer.name, cases: [], problem: `not shown: ${message(e)}` });
    }
  }
  return tables;
}
function git2(cwd, env, args) {
  return new Promise(
    (done) => execFile2(
      "git",
      ["-c", "core.hooksPath=/dev/null", ...args],
      { cwd, env, timeout: 3e5 },
      (error, stdout, stderr) => done({ ok: !error, out: `${stdout}${stderr}`.trim() })
    )
  );
}
function runScript(script, cwd, env, log, signal) {
  if (signal?.aborted) return Promise.resolve(-1);
  return new Promise((done) => {
    const child = spawn2("bash", ["-c", script], {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      detached: true
    });
    const group = (sig) => {
      try {
        if (child.pid) process.kill(-child.pid, sig);
      } catch {
      }
    };
    const onAbort = () => {
      group("SIGTERM");
      setTimeout(() => group("SIGKILL"), 5e3).unref();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    const pipe = (stream) => {
      let rest = "";
      stream.on("data", (c) => {
        const lines = (rest + c.toString("utf8")).split("\n");
        rest = lines.pop() ?? "";
        for (const l of lines) log(`base-setup: ${l}`);
      });
      stream.on("end", () => {
        if (rest) log(`base-setup: ${rest}`);
      });
    };
    pipe(child.stdout);
    pipe(child.stderr);
    child.on("error", () => done(-1));
    child.on("close", (code) => {
      signal?.removeEventListener("abort", onAbort);
      done(code ?? -1);
    });
  });
}
async function baseCommit(cwd, env, pr) {
  const head = await git2(cwd, env, ["cat-file", "commit", "HEAD"]);
  const parents = head.ok ? [...head.out.matchAll(/^parent ([0-9a-f]{40})$/gm)].map((m) => m[1]) : [];
  if (parents.length === 2 && parents[1] === pr.headSha && parents[0]) return parents[0];
  return pr.baseSha;
}
async function finishedBase(ctx, result, sha) {
  const { api, inputs } = ctx;
  const wanted = (await resolveScorers(api, inputs.project, inputs.scorers)).map((s) => s.id).sort();
  const r = await api.send(
    "listing the runs",
    () => api.client.GET("/v1/runs", {
      params: {
        query: {
          project: inputs.project,
          dataset: result.dataset.id,
          version: result.dataset.version,
          status: "finished",
          limit: 200
        }
      }
    }),
    { retry: true }
  );
  const runs = r.body.runs;
  const found = runs.find(
    (run) => run.name === `base-${sha.slice(0, 7)}` && run.git.commit === sha && run.trials === inputs.trials && JSON.stringify([...run.scorers].sort()) === JSON.stringify(wanted)
  );
  return found?.id ?? null;
}
async function rerunBase(ctx, result, pr, command) {
  const { io, wf, inputs, api } = ctx;
  const env = commandEnv(io.env);
  const signal = io.signal;
  const sha = await baseCommit(io.cwd, env, pr);
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new UsageError("baseline rerun: the event names no base commit to run");
  const short = sha.slice(0, 7);
  const reused = await finishedBase(ctx, result, sha);
  if (reused) {
    wf.log(`the base commit ${short} has a finished run already (base-${short}, ${reused}): comparing with it`);
    return { runId: reused, sha };
  }
  if (!(await git2(io.cwd, env, ["cat-file", "-e", `${sha}^{commit}`])).ok) {
    wf.log(`fetching the base commit ${short}`);
    const fetched = await git2(io.cwd, env, ["fetch", "--no-tags", "--depth=1", "origin", sha]);
    if (!fetched.ok)
      throw new FormylError(
        `baseline rerun: couldn't fetch the base commit ${short} from origin (${fetched.out}). In a private repository actions/checkout must keep its credentials (persist-credentials: true, its default).`
      );
  }
  const dir = await mkdtemp2(join3(io.env.RUNNER_TEMP || tmpdir2(), "formyl-base-"));
  const tree = join3(dir, "tree");
  const added = await git2(io.cwd, env, ["worktree", "add", "--detach", tree, sha]);
  if (!added.ok) {
    await rm3(dir, { recursive: true, force: true });
    throw new FormylError(`baseline rerun: couldn't check out the base commit ${short} (${added.out})`);
  }
  try {
    if (inputs.baseSetup.trim()) {
      wf.log(`base-setup in the base commit ${short}`);
      const code = await runScript(inputs.baseSetup, tree, env, wf.log, signal);
      if (signal?.aborted) throw new Interrupted("interrupted during base-setup");
      if (code !== 0) throw new FormylError(`base-setup exited ${code} in the base commit ${short}'s work tree`);
    }
    wf.log(`running the base commit ${short}`);
    const base = await runEval(
      {
        project: inputs.project,
        dataset: { name: result.dataset.id, version: result.dataset.version },
        trials: inputs.trials,
        name: `base-${short}`,
        scorers: inputs.scorers,
        concurrency: inputs.concurrency,
        timeoutMs: inputs.timeoutMs,
        command
      },
      {
        api,
        env,
        cwd: tree,
        git: { commit: sha, branch: null },
        consoleUrl: ctx.consoleUrl,
        // Read once, by the pull request's run.
        workspace: result.workspace,
        log: wf.log,
        ...signal ? { signal } : {}
      }
    );
    if (base.interrupted)
      throw new Interrupted(`interrupted while running the base commit: its run ${base.url} stays running`);
    wf.log(`base run ${base.run.name}: ${base.url}`);
    if (base.problems.length > 0)
      wf.log(`base run: ${base.problems.length} values the command wrote could not be sent (they count as missing)`);
    await waitForScores(
      api,
      {
        runId: base.run.id,
        scorers: base.scorers,
        timeoutMs: inputs.scoresTimeoutMs,
        timeoutName: "scores-timeout",
        ...signal ? { signal } : {}
      },
      wf.log
    );
    return { runId: base.run.id, sha };
  } finally {
    await git2(io.cwd, env, ["worktree", "remove", "--force", tree]);
    await rm3(dir, { recursive: true, force: true });
  }
}
async function publish(io, wf, inputs, event, report) {
  const body = renderComment(report);
  wf.summary(body);
  if (!event.pr) return;
  if (!inputs.githubToken) {
    wf.warning("couldn't comment on the pull request: github-token is empty");
    return;
  }
  try {
    const github = createGithub({
      apiUrl: inputs.githubApiUrl,
      token: inputs.githubToken,
      repository: event.pr.baseRepo,
      version: VERSION,
      ...io.githubFetch ? { fetch: io.githubFetch } : {}
    });
    const done = await github.upsertComment(event.pr.number, report.marker, body);
    wf.log(`comment ${done.action}: ${done.url}`);
    if (done.author !== done.expected)
      wf.warning(
        `the comment was written as ${done.author}, but the Action looks for its comment by ${done.expected}, so the next run will add another: use the job token (the default github-token) or a personal token`
      );
  } catch (e) {
    wf.warning(
      `couldn't comment on the pull request: ${e.message}. The token (github-token) needs pull-requests: write: give the job \`permissions: pull-requests: write\`. The job summary has the comparison.`
    );
  }
}

// src/index.ts
var controller = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    if (controller.signal.aborted) {
      killAllCommands();
      process.exit(130);
    }
    process.stdout.write(`formyl: ${signal}: stopping the commands; the run stays running
`);
    controller.abort();
  });
runAction({
  env: process.env,
  cwd: process.cwd(),
  write: (text) => process.stdout.write(text),
  signal: controller.signal
}).then(
  (code) => {
    process.exitCode = code;
  },
  (e) => {
    process.stdout.write(`::error::${escapeData(e instanceof Error ? e.stack ?? e.message : String(e))}
`);
    process.exitCode = 1;
  }
);
