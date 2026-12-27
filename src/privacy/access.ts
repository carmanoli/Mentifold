export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function allowed(name: string) {
  return !!name.trim() && !/^[.\s]|[\\/:]|credential|secret|password|token|private[-_ ]?key|api[-_ ]?key|config|id_(rsa|ed25519|ecdsa|dsa)|^(node_modules|dist|build|out|coverage|target|vendor|__pycache__|cache|private-vault|ssh|keys?|infra-profile\.json)$|\.(pem|key|pfx|p12|env|kdbx|jks|ppk)$/i.test(name);
}

export function supported(name: string) {
  return allowed(name) && /\.(md|markdown|txt|pdf|png|jpe?g|webp|json|csv|ts|py|js)$/i.test(name);
}
