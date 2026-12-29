package org.flippercast.tv;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.io.IOException;
import java.net.InetAddress;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.LongSupplier;

import static org.flippercast.tv.Wire.*;

final class Bridge {
    record Reply(int status, String body) {}
    record Panel(String code, String name, String compare, int seconds, int sessions) {}
    private record Pending(String ticket, String name, long until, InetAddress peer, boolean approved) {}

    private record Command(String action, String json, long until) {}
    private record Session(InetAddress peer, long until, ArrayDeque<Command> commands) {}
    record Stream(InetAddress peer, String path, String owner) {}
    private final Consumer<Stream> media;
    private final Map<String, Session> sessions = new HashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final LongSupplier clock;
    private final Consumer<String> relay;
    private String code;
    private long codeUntil;
    private int attempts;
    private Pending pending;
    private long windowEnd;
    private int messages;
    private String state = "{\"v\":1,\"type\":\"state\",\"screen\":\"starting\",\"focus\":0,\"appId\":null,\"sourceId\":null}";

    Bridge(LongSupplier clock, Consumer<String> relay, Consumer<Stream> media) {
        this.media = media;
        this.clock = clock;
        this.relay = relay;
    }

    private String secret() {
        byte[] bytes = new byte[16];
        random.nextBytes(bytes);
        StringBuilder text = new StringBuilder(32);
        for (byte b : bytes) text.append(String.format(Locale.ROOT, "%02x", b));
        return text.toString();
    }

    private long expire() {
        long now = clock.getAsLong();
        if (now >= codeUntil) code = null;
        if (pending != null && pending.until <= now) pending = null;
        sessions.values().removeIf(session -> session.until <= now);
        return now;
    }

    synchronized void open() {
        long now = expire();
        if (pending != null) return;
        attempts = 0;
        code = String.format(Locale.ROOT, "%06d", random.nextInt(1000000));
        codeUntil = now + 120000;
    }

    synchronized Panel panel() {
        long now = expire();
        boolean confirm = pending != null && !pending.approved;
        long remaining = confirm ? pending.until - now : code == null ? 0 : codeUntil - now;
        return new Panel(code, confirm ? pending.name : null,
                confirm ? pending.ticket.substring(0, 6) : null,
                (int) ((remaining + 999) / 1000), sessions.size());
    }

    synchronized boolean approve(String displayed) {
        expire();
        if (pending == null || pending.approved || !pending.ticket.startsWith(displayed)
                || displayed.length() != 6) return false;
        pending = new Pending(pending.ticket, pending.name, pending.until, pending.peer, true);
        return true;
    }

    synchronized void cancel() {
        code = null;
        pending = null;
    }

    synchronized void revokeAll() {
        cancel();
        sessions.clear();
    }

    // TV requests are short-lived and scoped to sessions present when the request was made.
    synchronized void enqueue(JsonObject event) {
        long now = expire();
        integer(event.get("v"), 1, 1);
        check("request".equals(string(event, "type")));
        String action = string(event, "action");
        if (!Arrays.asList("scan", "pair", "cancel", "forget", "player", "package").contains(action)) return;
        String json = JSON.toJson(event);
        if (json.getBytes(StandardCharsets.UTF_8).length > 511) return;
        for (Session session : sessions.values()) {
            ArrayDeque<Command> queue = session.commands;
            queue.removeIf(c -> c.until <= now || (action.equals("cancel") && c.action.equals("pair")));
            if (queue.size() >= 4) queue.removeFirst();
            queue.addLast(new Command(action, json, now + 10000));
        }
    }

    synchronized void updateState(String raw) {
        if (raw == null || raw.length() > 4096) return;
        try {
            JsonObject event = parse(raw);
            integer(event.get("v"), 1, 1);
            check("state".equals(string(event, "type")));
            JsonObject clean = new JsonObject();
            for (String key : new String[]{"v", "type", "screen", "appId", "focus", "sourceId"}) {
                JsonElement value = event.get(key);
                check(value == null || value.isJsonNull() || value.isJsonPrimitive());
                clean.add(key, value);
            }
            String value = JSON.toJson(clean);
            if (value.getBytes(StandardCharsets.UTF_8).length <= 511) state = value;
        } catch (IOException | RuntimeException ignored) {
            // A malformed renderer update never replaces the last valid selection.
        }
    }

    static Reply error(int status, String message) {
        return new Reply(status, "{\"error\":\"" + message + "\"}");
    }

    synchronized boolean active(Stream stream) {
        expire();
        return stream != null && sessions.containsKey(stream.owner);
    }

    synchronized Reply request(String path, String auth, String body, InetAddress peer) {
        long now = expire();
        String bearer = auth != null && auth.startsWith("Bearer ") ? auth.substring(7) : "";
        if (!path.equals("/api/pair") && !path.equals("/api/status") && (!sessions.containsKey(bearer) || !sessions.get(bearer).peer.equals(peer)))
            return error(401, "unauthorized");
        try {
            JsonObject payload = parse(body);
            switch (path) {
                case "/api/pair":
                    if (pending != null) return error(409, "pending");
                    String name = payload.has("name") ? string(payload, "name") : "Phone";
                    check(name.matches("[ -~]{1,32}") && !name.trim().isEmpty());
                    if (sessions.size() >= 8) return error(429, "session limit");
                    if (attempts >= 5) return error(429, "request new code");
                    if (code == null || !code.equals(string(payload, "code"))) {
                        if (++attempts >= 5) code = null;
                        return error(401, "invalid code");
                    }
                    code = null;
                    pending = new Pending(secret(), name, now + 60000, peer, false);
                    return new Reply(202, "{\"status\":\"pending\",\"ticket\":\"" +
                            pending.ticket + "\",\"expiresIn\":60}");
                case "/api/status":
                    if (pending == null || !pending.peer.equals(peer) || !pending.ticket.equals(string(payload, "ticket")))
                        return error(401, "invalid ticket");
                    if (!pending.approved) return new Reply(202, "{\"status\":\"pending\"}");
                    pending = null;
                    String token = secret();
                    sessions.put(token, new Session(peer, now + 3600000, new ArrayDeque<>()));
                    return new Reply(200, "{\"status\":\"paired\",\"token\":\"" +
                            token + "\",\"expiresIn\":3600}");
                case "/api/poll":
                    ArrayDeque<Command> queue = sessions.get(bearer).commands;
                    while (!queue.isEmpty()) {
                        Command command = queue.removeFirst();
                        if (command.until > now) return new Reply(200, command.json);
                    }
                    return new Reply(200, state);
                case "/api/state": return new Reply(200, state);
                case "/api/revoke":
                    sessions.remove(bearer);
                    break;
                case "/api/message":
                    if (now >= windowEnd) {
                        messages = 0;
                        windowEnd = now + 1000;
                    }
                    if (++messages > 90) return error(429, "slow down");
                    if ("media".equals(string(payload, "type"))) {
                        integer(payload.get("v"), 1, 1);
                        String prefix = "http://" + peer.getHostAddress() + ":8788";
                        String url = string(payload, "url");
                        check(peer.isSiteLocalAddress() && payload.size() == 3 && url.startsWith(prefix)
                                && url.substring(prefix.length()).matches("/media/[a-f0-9]{32}"));
                        media.accept(new Stream(peer, url.substring(prefix.length()), bearer));
                        break;
                    }
                    validateMessage(payload);
                    relay.accept(payload.toString());
                    break;
                default: return error(404, "unknown endpoint");
            }
            return new Reply(200, "{\"ok\":true}");
        } catch (IOException | IllegalArgumentException | ArithmeticException e) {
            return error(400, "invalid message");
        }
    }
}
