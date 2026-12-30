package org.flippercast.tv;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import org.junit.*;
import java.io.*;
import java.net.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import static java.nio.charset.StandardCharsets.UTF_8;
import static org.junit.Assert.*;

public class LanServerTest {
    private final List<String> inbox = new ArrayList<>();
    private volatile long now;
    private final Bridge bridge = new Bridge(() -> now, inbox::add, item -> fail());
    private LanServer server;
    private Inet4Address loopback;

    @Before public void start() throws Exception {
        loopback = (Inet4Address) InetAddress.getByAddress(new byte[]{127,0,0,1});
        server = new LanServer(loopback, 0,
            path -> new FileInputStream(new File("build/receiver-assets",path)), bridge);
    }

    @After public void close() {
        server.close();
    }

    private String exchange(String request) throws Exception {
        try (Socket client = new Socket(loopback, Integer.parseInt(server.host.split(":")[1]))) {
            client.setSoTimeout(2500);
            client.getOutputStream().write(request.getBytes(UTF_8));
            client.shutdownOutput();
            return new String(client.getInputStream().readAllBytes(), UTF_8);
        }
    }

    private String get(String path) throws Exception {
        return exchange("GET " + path + " HTTP/1.1\r\nHost: " + server.host + "\r\n\r\n");
    }

    private String request(String path, String json, String token) {
        return "POST /api/" + path + " HTTP/1.1\r\nHost: " + server.host +
                "\r\nOrigin: http://" + server.host + "\r\nContent-Type: application/json; charset=utf-8\r\n" +
                (token == null ? "" : "Authorization: Bearer " + token + "\r\n") +
                "Content-Length: " + json.getBytes(UTF_8).length + "\r\n\r\n" + json;
    }

    private String post(String path, String json, String token, int expected) throws Exception {
        String response = exchange(request(path, json, token));
        assertTrue(response.startsWith("HTTP/1.1 " + expected + " "));
        assertTrue(response.contains("Cache-Control: no-store"));
        assertFalse(response.contains("Access-Control-Allow-Origin"));
        return response.split("\r\n\r\n", 2)[1];
    }

    @Test public void assetsAndHttpFraming() throws Exception {
        assertTrue(get("/").contains("phone.js"));
        assertTrue(get("/phone/phone.js").contains("Content-Type: text/javascript"));
        assertTrue(get("/phone.js").contains("Content-Type: text/javascript"));
        assertTrue(get("/phone.css").contains("Content-Type: text/css"));
        for (String bad : List.of("/../tv/index.html", "/phone/%2e%2e/tv/index.html", "/frame.mjs", "/package-lock.json"))
            assertTrue(get(bad).startsWith("HTTP/1.1 404"));
        assertTrue(exchange("GET / HTTP/1.1\r\nHost: example.invalid\r\n\r\n").startsWith("HTTP/1.1 403"));
        String head = "POST /api/pair HTTP/1.1\r\nHost: " + server.host + "\r\n";
        assertTrue(exchange(head + "Origin: null\r\n\r\n").startsWith("HTTP/1.1 403"));
        assertTrue(exchange(head + "Transfer-Encoding: chunked\r\n\r\n").startsWith("HTTP/1.1 400"));
        assertTrue(exchange(head + "Content-Type: text/plain\r\n\r\n").startsWith("HTTP/1.1 415"));
        head += "Content-Type: application/json\r\n";
        assertTrue(exchange(head + "Content-Length: 500000\r\n\r\n").startsWith("HTTP/1.1 413"));
        assertTrue(exchange(head + "Content-Length: 2\r\nContent-Length: 2\r\n\r\n{}").startsWith("HTTP/1.1 400"));
    }

    private String approvedTicket(String name) throws Exception {
        bridge.open();
        String challenge = "{\"code\":\"" + bridge.panel().code() + "\",\"name\":\"" + name + "\"}";
        String ticket = Wire.string(Wire.parse(post("pair",challenge,null,202)), "ticket");
        assertTrue(bridge.approve(ticket.substring(0,6)));
        return "{\"ticket\":\"" + ticket + "\"}";
    }

    private String pair(String name) throws Exception {
        return Wire.string(Wire.parse(post("status", approvedTicket(name), null, 200)), "token");
    }

    // Two chunks, with just one byte left when interrupted.
    private static final String RAW = "x".repeat(240) + "!";
    private static final String OFFER = "{\"v\":1,\"type\":\"sd_offer\",\"raw\":\"" + RAW + "\"}";

    private String read(String hash, int offset) {
        return "{\"v\":1,\"type\":\"sd_get\",\"sha256\":\"" + hash + "\",\"offset\":" + offset + "}";
    }

    private String installed(String hash) {
        return "{\"v\":1,\"type\":\"sd_result\",\"sha256\":\"" + hash + "\",\"status\":\"installed\"}";
    }

    private String beginTransfer(String phone, String esp) throws Exception {
        post("message", OFFER, phone, 200);
        String hash = Wire.string(Wire.parse(post("poll", "{}", esp, 200)), "sha256");
        JsonObject first = Wire.parse(post("message", read(hash, 0), esp, 200));
        assertEquals(240, Base64.getDecoder().decode(Wire.string(first, "data")).length);
        return hash;
    }

    private void recover(String phone, String esp, String hash) throws Exception {
        assertEquals("state", Wire.string(Wire.parse(post("poll", "{}", esp, 200)), "type"));
        post("message", read(hash, 240), esp, 409);
        post("message", installed(hash), esp, 409);

        // A new offer of identical bytes still needs a poll and a read from zero.
        post("message", OFFER, phone, 200);
        post("message", read(hash, 0), esp, 409);
        assertEquals(hash, Wire.string(Wire.parse(post("poll", "{}", esp, 200)), "sha256"));
        post("message", read(hash, 240), esp, 400);
        post("message", installed(hash), esp, 409);
        assertEquals("pending", Wire.string(Wire.parse(post("state", "{}", phone, 200)), "sdStatus"));
        completeTransfer(phone, esp, hash, RAW);
    }

    @Test public void truncatedLastReadDoesNotAdvanceTransfer() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String hash = beginTransfer(phone, esp);
        // EOF one byte short of Content-Length, even though the JSON itself is complete.
        String frame = request("message", read(hash, 240) + " ", esp);
        assertTrue(exchange(frame.substring(0, frame.length() - 1)).startsWith("HTTP/1.1 400"));
        post("message", installed(hash), esp, 409);
        assertEquals("pending", Wire.string(Wire.parse(post("state", "{}", phone, 200)), "sdStatus"));
        completeTransfer(phone, esp, hash, RAW);
    }

    @Test public void approvedTicketAndRetriedOfferExpireAtTheirOwnDeadlines() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String hash = beginTransfer(phone, esp);
        String ticket = approvedTicket("Tablet");
        now = 60_000;
        post("status", ticket, null, 401);
        now = 119_999;
        post("message", read(hash, 0), esp, 200);
        now = 120_000;
        post("message", read(hash, 240), esp, 409);
        assertEquals("failed", Wire.string(Wire.parse(post("state", "{}", phone, 200)), "sdStatus"));
        recover(phone, esp, hash);
    }

    @Test public void recipientRevocationRequiresNewOffer() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String hash = beginTransfer(phone, esp);
        post("revoke", "{}", esp, 200);
        checkRecipientLoss(phone, esp, hash);
    }

    @Test public void recipientExpiryRequiresNewOffer() throws Exception {
        String esp = pair("FlipperCast");
        now = 3_599_999;
        String phone = pair("Phone");
        String hash = beginTransfer(phone, esp);
        now++;
        checkRecipientLoss(phone, esp, hash);
    }

    private void checkRecipientLoss(String phone, String esp, String hash) throws Exception {
        post("message", read(hash, 240), esp, 401);
        post("message", installed(hash), esp, 401);
        assertEquals("failed", Wire.string(Wire.parse(post("state", "{}", phone, 200)), "sdStatus"));
        String replacement = pair("FlipperCast");
        assertFalse(Wire.parse(post("state", "{}", replacement, 200)).has("sdStatus"));
        recover(phone, replacement, hash);
    }

    @Test public void senderRevocationDiscardsPartialTransfer() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String hash = beginTransfer(phone, esp);
        post("revoke", "{}", phone, 200);
        checkSenderLoss(phone, esp, hash);
    }

    @Test public void senderExpiryDiscardsPartialTransfer() throws Exception {
        String phone = pair("Phone");
        now = 3_599_999;
        String esp = pair("FlipperCast");
        String hash = beginTransfer(phone, esp);
        now++;
        checkSenderLoss(phone, esp, hash);
    }

    private void checkSenderLoss(String phone, String esp, String hash) throws Exception {
        post("message", read(hash, 240), esp, 409);
        post("state", "{}", phone, 401);
        post("message", OFFER, phone, 401);
        String replacement = pair("Phone");
        assertFalse(Wire.parse(post("state", "{}", replacement, 200)).has("sdStatus"));
        recover(replacement, esp, hash);
    }

    @Test public void tvRevokeKeepsOldTicketsAndSessionsInvalidAfterPairingAgain() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String hash = beginTransfer(phone, esp);
        String oldTicket = approvedTicket("Tablet");
        bridge.revokeAll();

        String ticket = approvedTicket("Phone");
        post("status", oldTicket, null, 401);
        String replacement = Wire.string(Wire.parse(post("status", ticket, null, 200)), "token");
        post("status", ticket, null, 401);
        post("revoke", "{}", phone, 401);
        post("poll", "{}", esp, 401);
        assertFalse(Wire.parse(post("state", "{}", replacement, 200)).has("sdStatus"));
        recover(replacement, pair("FlipperCast"), hash);
    }

    @Test public void listenerRestartDropsPendingTicketAndPartialTransferOnlyOnce() throws Exception {
        String phone = pair("Phone"), esp = pair("FlipperCast");
        String hash = beginTransfer(phone, esp);
        String ticket = approvedTicket("Tablet");
        LanServer previous = server;
        previous.close();
        start();
        post("status", ticket, null, 401);
        post("state", "{}", phone, 401);
        post("message", read(hash, 240), esp, 401);

        String freshPhone = pair("Phone"), freshEsp = pair("FlipperCast");
        previous.close(); // A delayed accept-loop cleanup must not revoke the new sessions.
        recover(freshPhone, freshEsp, hash);
    }

    @Test public void sdRoundTripMatchesBundledReleaseBytesOverHttp() throws Exception {
        String source = new String(Files.readAllBytes(Path.of("build/receiver-assets/tv/snapshot.js")), UTF_8);
        String json = source.substring(source.indexOf('['), source.lastIndexOf(']') + 1);
        JsonObject files = JsonParser.parseString(json).getAsJsonArray().get(0)
                .getAsJsonObject().getAsJsonObject("files");
        String hash = files.keySet().iterator().next();
        String raw = Wire.string(files, hash);
        String phone = pair("Phone"), esp = pair("FlipperCast");
        post("message", "{\"v\":1,\"type\":\"sd_offer\",\"raw\":" + Wire.JSON.toJson(raw) + "}", phone, 200);
        JsonObject metadata = Wire.parse(post("poll", "{}", esp, 200));
        assertEquals(hash, Wire.string(metadata, "sha256"));
        assertEquals(raw.getBytes(UTF_8).length, metadata.get("size").getAsInt());
        completeTransfer(phone, esp, hash, raw);
    }

    private void completeTransfer(String phone, String esp, String hash, String raw) throws Exception {
        byte[] expected = raw.getBytes(UTF_8);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        while (bytes.size() < expected.length) {
            String response = post("message", read(hash, bytes.size()), esp, 200);
            assertTrue(response.getBytes(UTF_8).length <= 511);
            JsonObject data = Wire.parse(response);
            assertEquals(bytes.size(), data.get("offset").getAsInt());
            byte[] chunk = Base64.getDecoder().decode(Wire.string(data, "data"));
            assertTrue(chunk.length > 0 && chunk.length <= 240);
            bytes.write(chunk);
        }
        assertArrayEquals(expected, bytes.toByteArray());
        post("message", installed(hash), esp, 200);
        assertEquals("installed", Wire.string(Wire.parse(post("state", "{}", phone, 200)), "sdStatus"));
        assertFalse(Wire.parse(post("state", "{}", esp, 200)).has("sdStatus"));
        assertTrue(inbox.isEmpty());
    }

    @Test public void endToEndApprovalAndRevocation() throws Exception {
        bridge.open();
        String challenge = "{\"code\":\"" + bridge.panel().code() + "\",\"name\":\"Phone\"}";
        String ticket = Wire.string(Wire.parse(post("pair",challenge,null,202)), "ticket");
        String poll = "{\"ticket\":\"" + ticket + "\"}";
        post("status", poll, null, 202);
        post("message", BridgeTest.OK, null, 401);
        assertTrue(bridge.approve(ticket.substring(0,6)));
        String token = Wire.string(Wire.parse(post("status",poll,null,200)), "token");
        post("message", BridgeTest.OK, token, 200);
        assertEquals(List.of(BridgeTest.OK), inbox);
        assertTrue(post("state","{}",token,200).contains("starting"));
        post("revoke","{}",token,200);
        post("message", BridgeTest.OK, token, 401);
    }
}
