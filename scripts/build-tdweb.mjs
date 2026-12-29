import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { access, readdir, readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { delimiter, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const checkout = process.argv[2];
if (!checkout) {
  console.error("Usage: npm run tdweb:build -- /path/to/tdlib");
  process.exit(1);
}

const webDirectory = resolve(checkout, "example/web");
const directory = resolve(webDirectory, "tdweb");
const wasm = resolve(directory, "src/prebuilt/release/td_wasm.wasm");
const output = fileURLToPath(new URL("../public/tdweb/", import.meta.url));
const require = createRequire(resolve(directory, "package.json"));

try {
  await access(resolve(directory, "package.json"));
  if (!existsSync(wasm)) {
    const instructions = await readFile(resolve(webDirectory, "build-tdlib.sh"), "utf8");
    const requiredVersion = instructions.match(/emcc (\d+\.\d+\.\d+) check failed/)?.[1];
    const emcc = (process.env.PATH ?? "").split(delimiter)
      .map((entry) => resolve(entry, "emcc"))
      .find((candidate) => existsSync(candidate));
    if (!emcc) {
      const version = requiredVersion ? ` ${requiredVersion}` : "";
      throw new Error(`Emscripten${version} is not active. Open Bash and source your SDK's emsdk_env.sh.`);
    }
    const versionFile = resolve(dirname(await realpath(emcc)), "emscripten-version.txt");
    if (requiredVersion && existsSync(versionFile)) {
      const compilerVersion = (await readFile(versionFile, "utf8")).match(/\d+\.\d+\.\d+/)?.[0];
      if (compilerVersion && compilerVersion !== requiredVersion) {
        throw new Error(`TDLib requires Emscripten ${requiredVersion}. Active emcc is ${compilerVersion}. Install and activate ${requiredVersion} with emsdk, then source emsdk_env.sh in Bash.`);
      }
    }
    for (const script of ["build-openssl.sh", "build-tdlib.sh", "copy-tdlib.sh"]) {
      execFileSync("sh", [script], { cwd: webDirectory, stdio: "inherit" });
    }
  }
  await access(wasm);
  if (!existsSync(resolve(directory, "node_modules/webpack/package.json"))) {
    execFileSync("npm", ["ci"], { cwd: directory, stdio: "inherit" });
  }
  const webpack = require("webpack");
  const names = ["webpack.config.js", "webpack.config.cjs", "webpack.config.mjs"];
  const files = await readdir(directory);
  const configName = names.find((name) => files.includes(name));
  if (!configName) throw new Error("The TDWeb checkout does not contain a Webpack config.");
  process.chdir(directory);
  const { default: upstream } = await import(pathToFileURL(resolve(directory, configName)).href);
  const config = typeof upstream === "function" ? await upstream({}, { mode: "production" }) : upstream;
  const { library, libraryTarget, libraryExport, umdNamedDefine, ...upstreamOutput } = config.output ?? {};
  const compiler = webpack({
    ...config,
    mode: "production",
    context: directory,
    output: {
      ...upstreamOutput,
      path: output,
      filename: "tdweb.js",
      publicPath: "auto",
      library: { name: "PhilegramTDWeb", type: "window" },
    },
  });

  await new Promise((resolveBuild, reject) => {
    compiler.run((error, stats) => {
      compiler.close((closeError) => {
        if (error || closeError) return reject(error ?? closeError);
        if (!stats || stats.hasErrors()) {
          return reject(new Error(stats?.toString({ all: false, errors: true }) ?? "Webpack did not complete."));
        }
        resolveBuild();
      });
    });
  });
  console.log(`TDWeb runtime built in ${output}`);
} catch (error) {
  console.error(error.message);
  console.error("Check the TDLib checkout and the SDK prerequisites in its example/web/README.md.");
  process.exitCode = 1;
}
