package org.flippercast.tv;

import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.*;

import static java.nio.charset.StandardCharsets.*;
import static org.flippercast.tv.Bridge.*;

final class LanServer implements Closeable {
    static final int PORT = 8787;

    interface Assets { InputStream open(String path) throws IOException; }

    private final ServerSocket listener;
    private final ThreadPoolExecutor workers = new ThreadPoolExecutor(0, 8, 10,
            TimeUnit.SECONDS, new SynchronousQueue<>());
    private final Set<Socket> clients = ConcurrentHashMap.newKeySet();
    private final Assets assets;
    private final Bridge bridge;
    final String host;

    LanServer(Inet4Address address, int port, Assets assets, Bridge bridge) throws IOException {
        this.bridge = bridge;
        this.assets = assets;
        listener = new ServerSocket(port, 8, address);
        host = address.getHostAddress() + ":" + listener.getLocalPort();
        new Thread(this::accept, "phone-http").start();
    }

    boolean isOpen() { return !listener.isClosed(); }

    private void accept() {
        while (!listener.isClosed()) {
            try {
                Socket socket = listener.accept();
                clients.add(socket);
                InetAddress peer = socket.getInetAddress();
                if (peer.isSiteLocalAddress() || peer.isLoopbackAddress()) {
                    try {
                        workers.execute(() -> serve(socket));
                        continue;
                    } catch (RejectedExecutionException full) {
                        // Never queue an unbounded number of sockets on a TV.
                    }
                }
                disconnect(socket);
            } catch (IOException closed) {
                close();
            }
        }
    }

    private void disconnect(Socket socket) {
        clients.remove(socket);
        try { socket.close(); } catch (IOException ignored) {}
    }

    @Override public synchronized void close() {
        // Closing the listener also wakes accept(), which calls close() again.
        if (listener.isClosed()) return;
        try { listener.close(); } catch (IOException ignored) {}
        workers.shutdownNow();
        for (Socket socket : clients) disconnect(socket);
        bridge.revokeAll();
    }

    private void serve(Socket socket) {
        try {
            socket.setSoTimeout(4000);
            OutputStream out = socket.getOutputStream();
            Reply result;
            try {
                result = handle(new BufferedInputStream(socket.getInputStream()), out, socket.getInetAddress());
            } catch (IllegalArgumentException | EOFException | CharacterCodingException malformed) {
                result = error(400, "malformed request");
            }
            if (result != null) {
                byte[] bytes = result.body().getBytes(UTF_8);
                headers(out, result.status(), "application/json", bytes.length);
                out.write(bytes);
            }
        } catch (IOException ignored) {
            // Timeout or disconnect. Do not log request data or credentials.
        } finally {
            disconnect(socket);
        }
    }

    static String line(InputStream in) throws IOException {
        StringBuilder text = new StringBuilder();
        for (int i = 0; i < 4096; i++) {
            int b = in.read();
            if (b < 0) throw new EOFException();
            if (b == '\r' && in.read() == '\n') return text.toString();
            Wire.check(b >= 32 && b <= 126);
            text.append((char) b);
        }
        throw new IllegalArgumentException();
    }

    static Map<String,String> readHeaders(InputStream in) throws IOException {
        Map<String,String> fields = new HashMap<>();
        int count = 0;
        while (true) {
            String header = line(in);
            if (header.isEmpty()) return fields;
            count += header.length();
            int colon = header.indexOf(':');
            Wire.check(count <= 16384 && colon > 0 && fields.size() < 64);
            String key = header.substring(0, colon).toLowerCase(Locale.ROOT);
            Wire.check(key.matches("[a-z0-9-]+") && !fields.containsKey(key));
            fields.put(key, header.substring(colon + 1).trim());
        }
    }

    private Reply handle(InputStream in, OutputStream out, InetAddress peer) throws IOException {
        String[] parts = line(in).split(" ");
        Wire.check(parts.length == 3 && parts[2].matches("HTTP/1\\.[01]"));
        Map<String,String> fields = readHeaders(in);
        if (!host.equals(fields.get("host")) || (fields.containsKey("origin") &&
                !("http://" + host).equals(fields.get("origin")))) return error(403, "host or origin");
        Wire.check(!fields.containsKey("transfer-encoding"));
        String path = parts[1];
        if (parts[0].equals("GET")) {
            path = path.split("\\?", 2)[0];
            if (path.equals("/")) path = "/phone/index.html";
            if (!path.startsWith("/phone/") && !path.startsWith("/shared/") &&
                    !path.equals("/tv/sdk.js") && !path.equals("/tv/snapshot.js")) path = "/phone" + path;
            if (!safe(path)) return error(404, "missing asset");
            try (InputStream file = assets.open(path.substring(1))) {
                headers(out, 200, mime(path), -1);
                byte[] buffer = new byte[8192];
                int n;
                while ((n = file.read(buffer)) != -1) out.write(buffer, 0, n);
                return null;
            } catch (FileNotFoundException missing) {
                return error(404, "missing asset");
            }
        }
        if (!parts[0].equals("POST") || !path.matches("/api/(pair|status|message|state|poll|revoke)"))
            return error(404, "unknown endpoint");
        if (!fields.getOrDefault("content-type","").split(";", 2)[0].trim()
                .equalsIgnoreCase("application/json")) return error(415, "expected JSON");
        String size = fields.getOrDefault("content-length", "");
        Wire.check(size.matches("[0-9]{1,9}"));
        int length = Integer.parseInt(size);
        if (length > (path.equals("/api/message") ? 264 * 1024 : 1024))
            return error(413, "body too large");
        byte[] bytes = new byte[length];
        new DataInputStream(in).readFully(bytes);
        String body = UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
        return bridge.request(path, fields.get("authorization"), body, peer);
    }

    static boolean safe(String path) {
        return path.length() < 256 && path.matches("/[a-zA-Z0-9_./-]+") && !path.contains("..")
                && !path.contains("/.") && !path.contains("//");
    }

    static String mime(String path) {
        if (path.endsWith(".js") || path.endsWith(".mjs")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static void headers(OutputStream out, int status, String mime, int length) throws IOException {
        String header = "HTTP/1.1 " + status + (status < 300 ? " OK" : " Error") +
                "\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff" +
                "\r\nX-Frame-Options: DENY\r\nReferrer-Policy: no-referrer" +
                "\r\nContent-Type: " + mime + (length < 0 ? "" : "\r\nContent-Length: " + length) + "\r\n\r\n";
        out.write(header.getBytes(US_ASCII));
    }
}
