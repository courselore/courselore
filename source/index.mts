import path from "node:path";
import childProcess from "node:child_process";
import * as node from "@radically-straightforward/node";
import * as caddy from "@radically-straightforward/caddy";

const modelsServerPromiseWithResolvers = Promise.withResolvers<void>();
node.childProcessKeepAlive(() => {
  const childProcessInstance = childProcess.spawn(
    process.argv[0],
    [
      "--enable-source-maps",
      path.join(import.meta.dirname, "models-server.mjs"),
    ],
    {
      env: {
        ...process.env,
        DOTENV_CONFIG_QUIET: "true",
        NODE_ENV: "production",
      },
      stdio: ["inherit", "inherit", "inherit", "pipe"],
    },
  );
  childProcessInstance.stdio[3]!.once("data", () => {
    modelsServerPromiseWithResolvers.resolve();
  });
  return childProcessInstance;
});
await modelsServerPromiseWithResolvers.promise;

const applicationJSON = childProcess.spawnSync(
  process.argv[0],
  [
    "--enable-source-maps",
    path.join(import.meta.dirname, "application.mjs"),
    ...process.argv.slice(2),
    "--type",
    "initialize",
  ],
  {
    env: {
      ...process.env,
      DOTENV_CONFIG_QUIET: "true",
    },
    stdio: ["inherit", "inherit", "inherit", "pipe"],
    encoding: "utf-8",
  },
).output[3];
if (typeof applicationJSON !== "string" || applicationJSON.trim() === "")
  process.exit();
const application = JSON.parse(applicationJSON);

for (const port of application.applicationConfiguration.ports)
  node.childProcessKeepAlive(() =>
    childProcess.spawn(
      process.argv[0],
      [
        "--enable-source-maps",
        path.join(import.meta.dirname, "application.mjs"),
        ...process.argv.slice(2),
        "--type",
        "webServer",
        "--port",
        String(port),
      ],
      {
        env: {
          ...process.env,
          NODE_ENV: application.userConfiguration.environment,
          DOTENV_CONFIG_QUIET: "true",
        },
        stdio: "inherit",
      },
    ),
  );

node.childProcessKeepAlive(() =>
  childProcess.spawn(
    process.argv[0],
    [
      "--enable-source-maps",
      path.join(import.meta.dirname, "application.mjs"),
      ...process.argv.slice(2),
      "--type",
      "emailServer",
    ],
    {
      env: {
        ...process.env,
        NODE_ENV: application.userConfiguration.environment,
        DOTENV_CONFIG_QUIET: "true",
      },
      stdio: "inherit",
    },
  ),
);

node.childProcessKeepAlive(() =>
  childProcess.spawn(
    process.argv[0],
    [
      "--enable-source-maps",
      path.join(import.meta.dirname, "application.mjs"),
      ...process.argv.slice(2),
      "--type",
      "backgroundJobWorker",
    ],
    {
      env: {
        ...process.env,
        NODE_ENV: application.userConfiguration.environment,
        DOTENV_CONFIG_QUIET: "true",
      },
      stdio: "inherit",
    },
  ),
);

node.childProcessKeepAlive(() =>
  caddy.start({
    ...application.userConfiguration,
    ...application.applicationConfiguration,
    untrustedStaticFilesRoots: [
      `/files/* "${application.userConfiguration.dataDirectory}"`,
    ],
  }),
);

if (application.userConfiguration.environment === "development")
  node.childProcessKeepAlive(() =>
    childProcess.spawn(
      path.join(
        import.meta.dirname,
        `../node_modules/.bin/maildev${process.platform === "win32" ? ".cmd" : ""}`,
      ),
      [
        "--web",
        "17000",
        "--smtp",
        "17001",
        "--mail-directory",
        path.join(application.userConfiguration.dataDirectory, "emails"),
      ],
      {
        stdio: "ignore",
        ...(process.platform === "win32" ? { shell: true } : {}),
      },
    ),
  );
