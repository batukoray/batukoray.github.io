// Rendered URLs belong to the root experiment HTML documents, not this module.
// Keep them inside the project when the server mounts it below an origin prefix.
export function projectPath(path) {
  return path.startsWith("/") && !path.startsWith("//") ? `.${path}` : path;
}
