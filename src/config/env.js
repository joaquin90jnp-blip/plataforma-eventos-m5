import "dotenv/config";

export function parsePort(value) {
  if (value === undefined || value === "") return 3000;
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(
      `PORT inválido: "${value}". Debe ser un entero entre 1 y 65535.`,
    );
  }
  return port;
}

const NODE_ENV = process.env.NODE_ENV ?? "development";

export const env = {
  PORT: parsePort(process.env.PORT),
  NODE_ENV,
  MONGO_URL: process.env.MONGO_URL ?? "",
  JWT_SECRET:
    process.env.JWT_SECRET ?? (NODE_ENV === "test" ? "test-secret" : ""),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "1h",
};
