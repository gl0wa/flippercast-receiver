package org.flippercast.tv;

import com.google.gson.JsonObject;
import org.junit.Test;
import java.io.IOException;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import static org.junit.Assert.*;

public class BridgeTest {
    long time;
    final List<String> events = new ArrayList<>();
    final List<Bridge.Stream> streams = new ArrayList<>();
    final InetAddress peer = address(2);
    final Bridge bridge = new Bridge(() -> time, events::add, streams::add);
    static final String OK = "{\"v\":1,\"type\":\"input\",\"key\":\"ok\"}";

    private static InetAddress address(int last) {
        try { return InetAddress.getByAddress(new byte[]{10,0,0,(byte) last}); }
        catch (IOException e) { throw new AssertionError(e); }
    }

    private String pair() throws IOException {
        bridge.open();
        String code = bridge.panel().code();
        assertTrue(code.matches("[0-9]{6}"));
        Bridge.Reply reply = bridge.request("/api/pair", null, "{\"code\":\"" + code + "\"}", peer);
        assertEquals(202, reply.status());
        assertNull(bridge.panel().code());
        String ticket = Wire.string(Wire.parse(reply.body()),"ticket");
        assertEquals(ticket.substring(0,6), bridge.panel().compare());
        return "{\"ticket\":\"" + ticket + "\"}";
    }

    private String auth() throws IOException {
        String ticket = pair();
        assertEquals(202, bridge.request("/api/status", null, ticket, peer).status());
        assertFalse(bridge.approve("zzzzzz"));
        assertTrue(bridge.approve(bridge.panel().compare()));
        assertEquals(401, bridge.request("/api/status", null, ticket, address(3)).status());
        Bridge.Reply granted = bridge.request("/api/status", null, ticket, peer);
        assertEquals(200, granted.status());
        assertEquals(401, bridge.request("/api/status", null, ticket, peer).status());
        return "Bearer " + Wire.string(Wire.parse(granted.body()),"token");
    }

    private int send(String token, String payload) {
        return bridge.request("/api/message",token,payload,peer).status();
    }

    @Test public void confirmationExpiryAndAttemptLimit() throws Exception {
        bridge.open();
        for (int i=0; i<5; i++)
            assertEquals(401, bridge.request("/api/pair",null,"{\"code\":\"invalid\"}",peer).status());
        assertNull(bridge.panel().code());
        assertEquals(429, bridge.request("/api/pair",null,"{}",peer).status());
        bridge.open();
        time += 120000;
        assertNull(bridge.panel().code());
        String first = pair();
        assertEquals(409, bridge.request("/api/pair",null,"{}",peer).status());
        bridge.cancel();
        assertEquals(401, bridge.request("/api/status",null,first,peer).status());
        String second = pair();
        time += 60000;
        assertEquals(401, bridge.request("/api/status",null,second,peer).status());
        assertEquals(401, send(null, OK));
    }

    @Test public void scopedStateAndSessionLifecycle() throws Exception {
        String token = auth();
        assertEquals(401, bridge.request("/api/message",token,OK,address(3)).status());
        assertEquals(200, send(token, OK));
        assertEquals(List.of(OK), events);
        bridge.updateState("{\"v\":1,\"type\":\"state\",\"screen\":\"app\",\"extra\":\"ignored\"}");
        JsonObject state = Wire.parse(bridge.request("/api/state",token,"{}",peer).body());
        assertEquals("app", Wire.string(state,"screen"));
        assertFalse(state.has("extra"));
        assertEquals(200, bridge.request("/api/revoke",token,"{}",peer).status());
        assertEquals(401, send(token, OK));
        String next = auth();
        time += 3600000;
        assertEquals(401, send(next, OK));
        String fresh = auth();
        bridge.revokeAll();
        assertEquals(401, send(fresh, OK));
    }

    @Test public void boundsStrictTypesAndExactBytes() throws Exception {
        String token = auth();
        for (String invalid : List.of("{}", "null", OK + "{}", OK.replace("1","1.2"),
                OK.replace("1","1e999"), OK.replace("1","1,\"v\":1"), OK.replace("ok","script"),
                OK.replace("\"ok\"","null"), "{\"v\":1,\"type\":\"input\",\"key\":'ok'}",
                "[".repeat(2000), "{\"v\":1,\"type\":\"package\",\"raw\":\"" + "a".repeat(16385) + "\"}"))
            assertEquals(400, send(token, invalid));
        assertTrue(events.isEmpty());
        String raw = "{\n  \"x\":\"' < & 🍏\"\n}\n";
        assertEquals(200, send(token, "{\"v\":1,\"type\":\"package\",\"raw\":" + Wire.JSON.toJson(raw) + "}"));
        assertEquals(raw, Wire.string(Wire.parse(events.get(0)),"raw"));
        assertEquals(200, send(token, "{\"v\":1,\"type\":\"catalog\",\"catalog\":{}}"));
        assertEquals(200, send(token, "{\"v\":1,\"type\":\"pad\",\"player\":2,\"connected\":true,\"axes\":[0,0,0,0],\"buttons\":0}"));
        assertEquals(200, send(token, "{\"v\":1,\"type\":\"signal\",\"band\":\"wifi\",\"ms\":123,\"channels\":[[1,3,-58]]}"));
    }

    @Test public void espCapabilitiesAndSignals() throws Exception {
        String token = auth();
        String caps = """
                {"v":1,"type":"capabilities","capabilities":{"schemaVersion":"1.0.0","runtime":"1.0.0",
                "sdk":"1.0.0","board":"esp32-s2","mode":"local","permissions":["signal.wifi",
                "signal.subghz","controller.input","player.sd"]}}
                """;
        assertEquals(200, send(token,caps));
        assertEquals(400, send(token,caps.replace("local","hybrid")));
        assertEquals(200, send(token,"""
                {"v":1,"type":"signal","band":"subghz","frequency":433920000,"rssi":-87}
                """));
        assertEquals(200, send(token,"""
                {"v":1,"type":"tracks","tracks":[{"id":"selected","title":"Selected MP3"}]}
                """));
        assertEquals(200, send(token,"""
                {"v":1,"type":"status","ble":"pairing"}
                """));
        assertEquals(400, send(token,"""
                {"v":1,"type":"status","ble":"pairing","details":"other"}
                """));
    }

    @Test public void pollingIsScopedBoundedAndExpires() throws Exception {
        String token = auth();
        String poll = "/api/poll";
        String scan = """
                {"v":1,"type":"request","action":"scan","band":"wifi"}""";
        assertEquals(401, bridge.request(poll,null,"{}",peer).status());
        bridge.enqueue(Wire.parse(scan));
        String newer = auth();
        assertTrue(bridge.request(poll,newer,"{}",peer).body().contains("starting"));
        assertEquals(scan, bridge.request(poll,token,"{}",peer).body());
        assertTrue(bridge.request(poll,token,"{}",peer).body().contains("starting"));
        bridge.enqueue(Wire.parse(scan));
        time += 10000;
        assertTrue(bridge.request(poll,token,"{}",peer).body().contains("starting"));
        bridge.enqueue(Wire.parse(scan.replace("scan","pair")));
        bridge.enqueue(Wire.parse(scan.replace("scan","cancel")));
        assertTrue(bridge.request(poll,token,"{}",peer).body().contains("cancel"));
    }

    @Test public void mediaOnlyOnSamePrivateSenderAndNeverSentToWebView() throws Exception {
        String token = auth();
        String event = "{\"v\":1,\"type\":\"media\",\"url\":\"http://10.0.0.2:8788/media/" + "f".repeat(32) + "\"}";
        for (String bad : List.of("localhost","10.0.0.3","10.0.0.2:8788@evil.invalid","127.0.0.1"))
            assertEquals(400,send(token,event.replace("10.0.0.2", bad)));
        assertEquals(400,send(token,event.replace("8788","80")));
        assertEquals(400,send(token,event.replace("/media/","/media/../")));
        assertEquals(200,send(token,event));
        assertTrue(events.isEmpty());
        assertTrue(bridge.active(streams.get(0)));
        bridge.revokeAll();
        assertFalse(bridge.active(streams.get(0)));
    }

    @Test public void rangeVerificationRejectsRedirectsAndInvalidOffsets() throws Exception {
        Map<String,String> headers = Map.of("content-range","bytes 50-99/100","content-length","50");
        assertEquals(100,EspSource.verifyRange("HTTP/1.1 206 Partial Content",headers,50));
        assertThrows(IOException.class, () -> EspSource.verifyRange("HTTP/1.1 302 Found",headers,50));
        assertThrows(IOException.class, () -> EspSource.verifyRange("HTTP/1.1 206 Partial Content",headers,0));
    }
}
