import { createServer } from "node:net";

// Test-only loopback capture server. It does not forward mail.
export async function startSmtpCapture() {
  const messages: string[] = [];
  const server = createServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 localhost test sink\r\n");
    let buffer = "";
    let readingData = false;
    let message = "";
    socket.on("data", (chunk) => {
      buffer += chunk;
      let end;
      while ((end = buffer.indexOf("\r\n")) !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (readingData) {
          if (line === ".") {
            messages.push(message);
            readingData = false;
            socket.write("250 accepted\r\n");
          } else {
            message += line + "\r\n";
          }
        } else if (line === "DATA") {
          readingData = true;
          message = "";
          socket.write("354 end with a dot\r\n");
        } else if (line === "QUIT") {
          socket.end("221 closing\r\n");
        } else {
          socket.write("250 localhost\r\n");
        }
      }
    });
    socket.on("error", () => socket.destroy());
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("SMTP capture did not bind to TCP.");
  return {
    messages, port: address.port,
    close: () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}
