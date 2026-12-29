package org.flippercast.tv;

import com.google.gson.JsonObject;
import org.junit.Test;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetAddress;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.junit.Assert.*;

public class SdTransferTest {
    private long now;
    private final Bridge bridge = new Bridge(() -> now,
            message -> fail("SD transfer reached renderer"), stream -> fail("Unexpected media"));
    private final InetAddress peer = InetAddress.getLoopbackAddress();

    // All clients share an IP here to ensure authorization is scoped to the paired token.
    private String pair(String name) throws IOException {
        bridge.open();
        String challenge = "{\"code\":\"" + bridge.panel().code() + "\",\"name\":\"" + name + "\"}";
        Bridge.Reply start = bridge.request("/api/pair", null, challenge, peer);
        String ticket = Wire.string(Wire.parse(start.body()), "ticket");
        assertTrue(bridge.approve(ticket.substring(0, 6)));
        Bridge.Reply approved = bridge.request("/api/status", null, "{\"ticket\":\"" + ticket + "\"}", peer);
        return "Bearer " + Wire.string(Wire.parse(approved.body()), "token");
    }

    private JsonObject post(String auth, String route, String body, int expected) throws IOException {
        Bridge.Reply result = bridge.request("/api/" + route, auth, body, peer);
        assertEquals(expected, result.status());
        if (route.equals("poll") || result.body().contains("sd_data"))
            assertTrue(result.body().getBytes(UTF_8).length <= 511);
        return Wire.parse(result.body());
    }

    private JsonObject poll(String auth) throws IOException {
        return post(auth, "poll", "{}", 200);
    }

    private JsonObject state(String auth) throws IOException {
        return post(auth, "state", "{}", 200);
    }

    private JsonObject message(String auth, String body, int status) throws IOException {
        return post(auth, "message", body, status);
    }

    private static String offer(String raw) {
        return "{\"v\":1,\"type\":\"sd_offer\",\"raw\":" + Wire.JSON.toJson(raw) + "}";
    }

    private static String get(String hash, String offset) {
        return "{\"v\":1,\"type\":\"sd_get\",\"sha256\":\"" + hash + "\",\"offset\":" + offset + "}";
    }

    private static String result(String hash, String status) {
        return "{\"v\":1,\"type\":\"sd_result\",\"sha256\":\"" + hash + "\",\"status\":\"" + status + "\"}";
    }

    @Test public void exactLimitSplitUnicodeRetryAndReport() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String prefix = "{\"name\":\"" + "a".repeat(230) + "🍏\"}\r\n";
        String raw = prefix + " ".repeat(16384 - prefix.getBytes(UTF_8).length);
        byte[] bytes = raw.getBytes(UTF_8);
        String digest = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        assertTrue(message(phone, offer(raw), 200).get("ok").getAsBoolean());
        assertEquals("pending", Wire.string(state(phone), "sdStatus"));
        assertFalse(state(esp).has("sdStatus"));
        assertFalse(poll(phone).has("sdStatus"));
        message(esp, get(digest, "0"), 409);
        JsonObject announcement = poll(esp);
        assertEquals(4, announcement.size());
        assertEquals("sd_offer", Wire.string(announcement, "type"));
        assertEquals(16384, announcement.get("size").getAsInt());
        assertEquals(digest, Wire.string(announcement, "sha256"));
        assertEquals("state", Wire.string(poll(esp), "type"));
        now += 10000;
        assertEquals(announcement, poll(esp));
        message(esp, result(digest, "installed"), 409);
        ByteArrayOutputStream received = new ByteArrayOutputStream();
        while (received.size() < bytes.length) {
            int offset = received.size();
            String request = get(digest, Integer.toString(offset));
            JsonObject response = message(esp, request, 200);
            assertEquals("sd_data", Wire.string(response, "type"));
            assertEquals(offset, response.get("offset").getAsInt());
            byte[] chunk = Base64.getDecoder().decode(Wire.string(response, "data"));
            assertEquals(Math.min(240, bytes.length - offset), chunk.length);
            if (offset == 0) {
                assertEquals(response, message(esp, request, 200));
                now += 10000;
                assertEquals("state", Wire.string(poll(esp), "type"));
            }
            received.write(chunk);
        }
        assertArrayEquals(bytes, received.toByteArray());
        message(esp, result(digest, "installed"), 200);
        message(esp, get(digest, "0"), 409);
        message(esp, result(digest, "failed"), 409);
        bridge.updateState("{\"v\":1,\"type\":\"state\",\"screen\":\"app\"}");
        assertEquals("installed", Wire.string(state(phone), "sdStatus"));
        assertEquals("app", Wire.string(state(phone), "screen"));
        assertFalse(state(esp).has("sdStatus"));
    }

    @Test public void rejectBusyUnauthorizedAndMalformedTransfers() throws Exception {
        String phone = pair("Phone"), other = pair("Tablet");
        String esp = pair("FlipperCast"), otherEsp = pair("FlipperCast");
        String body = offer("example");
        message(null, body, 401);
        message(esp, body, 400);
        message(phone, offer(""), 400);
        message(phone, offer("é".repeat(8193)), 400);
        message(phone, offer("\ud800"), 400);
        message(phone, body.replace("\"v\":1", "\"v\":2"), 400);
        message(phone, body, 200);
        message(phone, body, 409);
        message(other, body, 409);
        assertEquals("state", Wire.string(poll(other), "type"));
        String hash = Wire.string(poll(esp), "sha256");
        for (String token : List.of(otherEsp, other, phone)) {
            assertFalse(poll(token).has("sha256"));
            message(token, get(hash, "0"), 409);
            message(token, result(hash, "rejected"), 409);
        }
        message(esp, get("0".repeat(64), "0"), 409);
        message(esp, get("short", "0"), 400);
        for (String offset : List.of("-1", "1.5", "\"0\"", "2", "7", "2147483648"))
            message(esp, get(hash, offset), 400);
        message(esp, result(hash, "pending"), 400);
        message(esp, result(hash, "rejected"), 200);
        assertEquals("rejected", Wire.string(state(phone), "sdStatus"));
        assertFalse(state(other).has("sdStatus"));
        message(other, body, 200);
        assertEquals(hash, Wire.string(poll(esp), "sha256"));
        message(esp, result(hash, "failed"), 200);
        assertEquals("failed", Wire.string(state(other), "sdStatus"));
        assertEquals("rejected", Wire.string(state(phone), "sdStatus"));
    }

    @Test public void expiryAndRevocationDropPendingBytes() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String body = offer("package");
        message(phone, body, 200);
        String hash = Wire.string(poll(esp), "sha256");
        now = 119999;
        message(esp, get(hash, "0"), 200);
        now = 120000;
        message(esp, result(hash, "installed"), 409);
        assertEquals("failed", Wire.string(state(phone), "sdStatus"));
        message(phone, body, 200);
        poll(esp);
        post(esp, "revoke", "{}", 200);
        assertEquals("failed", Wire.string(state(phone), "sdStatus"));
        message(phone, body, 200);
        String replacement = pair("FlipperCast");
        poll(replacement);
        post(phone, "revoke", "{}", 200);
        message(replacement, get(hash, "0"), 409);
        String next = pair("Phone");
        message(next, body, 200);
        bridge.revokeAll();
        assertFalse(poll(pair("FlipperCast")).has("sha256"));
    }

    @Test public void senderSessionExpiryAlsoCancelsAnUnexpiredOffer() throws Exception {
        String phone = pair("Phone");
        now = 3599999;
        String esp = pair("FlipperCast");
        message(phone, offer("x"), 200);
        String digest = Wire.string(poll(esp), "sha256");
        now++;
        message(esp, get(digest, "0"), 409);
        post(phone, "state", "{}", 401);
    }
}
