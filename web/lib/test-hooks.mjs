// Loaded before the tests. A component may import a stylesheet or a next/font face, which only Next can build.
// In tests a stylesheet is nothing and a face is a blank class name. Both module systems are covered, because
// tsx can load a file either way.
import Module, { register } from "node:module";

const face = () => ({ className: "", variable: "", style: {} });
const fonts = { Archivo: face };

const load = Module._load;
Module._load = function (request, ...rest) {
  if (request.endsWith(".css")) return {};
  if (request === "next/font/google") return fonts;
  return load.call(this, request, ...rest);
};

const hooks = `
const font = "data:text/javascript," + encodeURIComponent("const face = () => ({ className: '', variable: '', style: {} }); export const Archivo = face;");
export async function resolve(specifier, context, next) {
  if (specifier.endsWith(".css")) return { url: "data:text/javascript,", shortCircuit: true };
  if (specifier === "next/font/google") return { url: font, shortCircuit: true };
  return next(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(hooks)}`);
