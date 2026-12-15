import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.File;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.file.Files;

/**
 * Tiny static file server for local frontend development.
 * Serves the frontend folder on http://localhost:5500
 * (same port VS Code Live Server uses).
 *
 * Usage: java StaticServer.java [rootDir]
 */
public class StaticServer {

    public static void main(String[] args) throws Exception {
        String root = args.length > 0
                ? args[0]
                : "E:\\Library-Management-System\\frontend";
        File rootDir = new File(root).getCanonicalFile();
        if (!rootDir.isDirectory()) {
            System.err.println("Root directory not found: " + rootDir);
            System.exit(1);
        }

        HttpServer server = HttpServer.create(new InetSocketAddress(5500), 0);
        server.createContext("/", exchange -> serve(rootDir, exchange));
        server.start();
        System.out.println("Static frontend server: http://localhost:5500 -> " + rootDir);
    }

    private static void serve(File rootDir, HttpExchange exchange) {
        try {
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/") || path.isEmpty()) {
                path = "/index.html";
            }

            File file = new File(rootDir, path.substring(1)).getCanonicalFile();
            // Never serve anything outside the root folder.
            if (!file.getPath().startsWith(rootDir.getPath()) || !file.isFile()) {
                respond(exchange, 404, "text/plain; charset=utf-8", "Not found".getBytes());
                return;
            }

            byte[] body = Files.readAllBytes(file.toPath());
            respond(exchange, 200, contentType(path), body);
        } catch (Exception e) {
            try {
                respond(exchange, 500, "text/plain; charset=utf-8",
                        ("Server error: " + e.getMessage()).getBytes());
            } catch (Exception ignored) {
                // connection already closed
            }
        }
    }

    private static void respond(HttpExchange exchange, int status, String contentType, byte[] body)
            throws java.io.IOException {
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.sendResponseHeaders(status, body.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(body);
        }
    }

    private static String contentType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html; charset=utf-8";
        if (lower.endsWith(".css"))  return "text/css; charset=utf-8";
        if (lower.endsWith(".js"))   return "application/javascript; charset=utf-8";
        if (lower.endsWith(".json")) return "application/json; charset=utf-8";
        if (lower.endsWith(".png"))  return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".svg"))  return "image/svg+xml";
        if (lower.endsWith(".ico"))  return "image/x-icon";
        return "application/octet-stream";
    }
}
