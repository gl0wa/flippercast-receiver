package org.flippercast.tv;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.io.IOException;
import java.net.InetAddress;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Base64;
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
    static final String ESP_NAME = "FlipperCast";

    private static final class Session {
        final InetAddress peer;
        final long until;
        final boolean esp;
        final ArrayDeque<Command> commands = new ArrayDeque<>();
        String sdStatus;

        Session(Pending pairing, long until) {
            peer = pairing.peer;
            esp = ESP_NAME.equals(pairing.name);
            this.until = until;
        }
    }

    // One memory-only package per TV. Only the approved recipient that polled the
    // metadata may request bytes. The SDK and install decisions stay on the endpoints.
    private static final class SdOffer {
        final String sender;
        final byte[] bytes;
        final String digest;
        final long until;
        int sent;
        String recipient;
        long announceAt;

        SdOffer(String sender, String raw, long now) {
            check(!raw.isEmpty() && raw.length() <= 16384 && StandardCharsets.UTF_8.newEncoder().canEncode(raw));
            bytes = raw.getBytes(StandardCharsets.UTF_8);
            check(bytes.length <= 16384);
            this.sender = sender;
            until = now + 120000;
            announceAt = now;
            try {
                digest = hex(MessageDigest.getInstance("SHA-256").digest(bytes));
            } catch (NoSuchAlgorithmException impossible) {
                throw new AssertionError(impossible);
            }
        }

        Reply announce(String token, long now) {
            if (now < announceAt || sent != 0 || (recipient != null && !recipient.equals(token)))
                return null;
            recipient = token;
            announceAt = now + 10000;
            return new Reply(200, "{\"v\":1,\"type\":\"sd_offer\",\"size\":" + bytes.length +
                    ",\"sha256\":\"" + digest + "\"}");
        }

        Reply data(JsonObject payload) {
            integer(payload.get("offset"), 0, bytes.length - 1);
            int start = payload.get("offset").getAsInt();
            check(start <= sent); // Permit retries, never skip unread bytes.
            int end = Math.min(start + 240, bytes.length);
            String data = Base64.getEncoder().encodeToString(Arrays.copyOfRange(bytes, start, end));
            sent = Math.max(sent, end);
            return new Reply(200, "{\"v\":1,\"type\":\"sd_data\",\"offset\":" + start +
                    ",\"data\":\"" + data + "\"}");
        }
    }

    private SdOffer offer;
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
        return hex(bytes);
    }

    private static String hex(byte[] bytes) {
        StringBuilder text = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) text.append(String.format(Locale.ROOT, "%02x", b));
        return text.toString();
    }

    private void finishOffer(String status) {
        Session owner = sessions.get(offer.sender);
        if (owner != null) owner.sdStatus = status;
        Arrays.fill(offer.bytes, (byte) 0);
        offer = null;
    }

    synchronized long expire() {
        long now = clock.getAsLong();
        if (now >= codeUntil) code = null;
        if (pending != null && pending.until <= now) pending = null;
        sessions.values().removeIf(session -> session.until <= now);
        if (offer != null && (now >= offer.until || !sessions.containsKey(offer.sender)
                || (offer.recipient != null && !sessions.containsKey(offer.recipient)))) {
            finishOffer("failed");
        }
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
        if (offer != null) finishOffer("failed");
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

    private Reply sdMessage(String bearer, String type, JsonObject payload, long now) {
        integer(payload.get("v"), 1, 1);
        if ("sd_offer".equals(type)) {
            Session sender = sessions.get(bearer);
            check(!sender.esp && payload.size() == 3);
            if (offer != null) return error(409, "SD transfer already pending");
            offer = new SdOffer(bearer, string(payload, "raw"), now);
            sender.sdStatus = "pending";
        } else {
            check(payload.size() == 4 && ("sd_get".equals(type) || "sd_result".equals(type)));
            String digest = string(payload, "sha256");
            check(digest.matches("[0-9a-f]{64}"));
            if (offer == null || !bearer.equals(offer.recipient) || !digest.equals(offer.digest))
                return error(409, "no matching SD transfer");
            if ("sd_get".equals(type)) return offer.data(payload);
            String status = string(payload, "status");
            check(Arrays.asList("installed", "rejected", "failed").contains(status));
            if ("installed".equals(status) && offer.sent != offer.bytes.length)
                return error(409, "incomplete SD transfer");
            finishOffer(status);
        }
        return new Reply(200, "{\"ok\":true}");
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
                    String token = secret();
                    sessions.put(token, new Session(pending, now + 3600000));
                    pending = null;
                    return new Reply(200, "{\"status\":\"paired\",\"token\":\"" +
                            token + "\",\"expiresIn\":3600}");
                case "/api/poll":
                    Session session = sessions.get(bearer);
                    if (session.esp && offer != null) {
                        Reply announcement = offer.announce(bearer, now);
                        if (announcement != null) return announcement;
                    }
                    ArrayDeque<Command> queue = session.commands;
                    while (!queue.isEmpty()) {
                        Command command = queue.removeFirst();
                        if (command.until > now) return new Reply(200, command.json);
                    }
                    return new Reply(200, state);
                case "/api/state":
                    String status = sessions.get(bearer).sdStatus;
                    if (status == null) return new Reply(200, state);
                    JsonObject selection = parse(state);
                    selection.addProperty("sdStatus", status);
                    return new Reply(200, JSON.toJson(selection));
                case "/api/revoke":
                    sessions.remove(bearer);
                    expire();
                    break;
                case "/api/message":
                    if (now >= windowEnd) {
                        messages = 0;
                        windowEnd = now + 1000;
                    }
                    if (++messages > 90) return error(429, "slow down");
                    String type = string(payload, "type");
                    if (type.startsWith("sd_")) return sdMessage(bearer, type, payload, now);
                    if ("media".equals(type)) {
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
