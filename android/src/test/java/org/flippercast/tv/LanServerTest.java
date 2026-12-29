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
    private final Bridge bridge = new Bridge(() -> 0L, inbox::add, item -> fail());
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

    private String post(String path, String json, String token, int expected) throws Exception {
        String response = exchange("POST /api/" + path + " HTTP/1.1\r\nHost: " + server.host +
                "\r\nOrigin: http://" + server.host + "\r\nContent-Type: application/json; charset=utf-8\r\n" +
                (token == null ? "" : "Authorization: Bearer " + token + "\r\n") +
                "Content-Length: " + json.getBytes(UTF_8).length + "\r\n\r\n" + json);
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

    private String pair(String name) throws Exception {
        bridge.open();
        String challenge = "{\"code\":\"" + bridge.panel().code() + "\",\"name\":\"" + name + "\"}";
        String ticket = Wire.string(Wire.parse(post("pair",challenge,null,202)), "ticket");
        assertTrue(bridge.approve(ticket.substring(0,6)));
        String poll = "{\"ticket\":\"" + ticket + "\"}";
        return Wire.string(Wire.parse(post("status",poll,null,200)), "token");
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
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        while (bytes.size() < metadata.get("size").getAsInt()) {
            String request = "{\"v\":1,\"type\":\"sd_get\",\"sha256\":\"" + hash +
                    "\",\"offset\":" + bytes.size() + "}";
            String response = post("message", request, esp, 200);
            assertTrue(response.getBytes(UTF_8).length <= 511);
            JsonObject data = Wire.parse(response);
            assertEquals(bytes.size(), data.get("offset").getAsInt());
            byte[] chunk = Base64.getDecoder().decode(Wire.string(data, "data"));
            assertTrue(chunk.length > 0 && chunk.length <= 240);
            bytes.write(chunk);
        }
        assertArrayEquals(raw.getBytes(UTF_8), bytes.toByteArray());
        post("message", "{\"v\":1,\"type\":\"sd_result\",\"sha256\":\"" + hash +
                "\",\"status\":\"installed\"}", esp, 200);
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
