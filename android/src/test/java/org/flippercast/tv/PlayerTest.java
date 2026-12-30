package org.flippercast.tv;

import com.google.gson.JsonObject;
import org.junit.Test;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.List;
import static org.junit.Assert.*;

public class PlayerTest {
    private static final class Fake implements Player.Playback {
        Runnable prepared, ended, failed;
        int starts, pauses, releases, duration = 12345;
        final List<Integer> seeks = new ArrayList<>();
        boolean invalid;
        void check() { if (invalid || releases != 0) throw new IllegalStateException(); }
        public void prepare(Runnable prepared, Runnable ended, Runnable failed) {
            this.prepared = prepared;
            this.ended = ended;
            this.failed = failed;
        }
        public void start() { check(); starts++; }
        public void pause() { check(); pauses++; }
        public void seekTo(int millis) { check(); seeks.add(millis); }
        public boolean isPlaying() { check(); return false; } // still buffering
        public int position() { check(); return 500; }
        public int duration() { check(); return duration; }
        public void release() { releases++; }
    }

    private long now;
    private final Bridge bridge = new Bridge(() -> now, unused -> {}, unused -> {});
    private final List<String> messages = new ArrayList<>();
    private final List<Fake> attempts = new ArrayList<>();
    private int errors;
    private final Player player = new Player((network, stream) -> {
        Fake fake = new Fake();
        attempts.add(fake);
        return fake;
    }, messages::add, () -> errors++);

    private Fake select() throws Exception {
        InetAddress peer = InetAddress.getLoopbackAddress();
        bridge.open();
        String body = bridge.request("/api/pair", null, "{\"code\":\"" + bridge.panel().code() + "\"}", peer).body();
        String ticket = Wire.string(Wire.parse(body), "ticket");
        assertTrue(bridge.approve(bridge.panel().compare()));
        String granted = bridge.request("/api/status", null, "{\"ticket\":\"" + ticket + "\"}", peer).body();
        player.select(null, new Bridge.Stream(peer, "/media/test", Wire.string(Wire.parse(granted), "token")));
        return attempts.get(attempts.size() - 1);
    }

    private void command(String action) throws Exception {
        player.command(Wire.parse("{\"command\":\"" + action + "\",\"id\":\"selected\"}"));
    }

    private void seek(String value) throws Exception {
        player.command(Wire.parse("{\"command\":\"seek\",\"id\":\"selected\",\"position\":" + value + "}"));
    }

    @Test public void pauseBeforePreparedAndWhileBufferingTracksIntent() throws Exception {
        Fake fake = select();
        Wire.validateMessage(Wire.parse(messages.get(0)));
        command("pause");
        fake.prepared.run();
        assertEquals(0, fake.starts);
        assertEquals(0, fake.pauses);
        player.control("playpause");
        command("play");
        assertEquals(1, fake.starts);
        player.control("playpause");
        command("pause");
        assertEquals(1, fake.pauses);
        player.tick(bridge);
        JsonObject update = Wire.parse(messages.get(1));
        assertEquals("selected", Wire.string(update, "id"));
        assertFalse(update.get("playing").getAsBoolean());
        assertEquals(0.5, update.get("position").getAsDouble(), 0);
    }

    @Test public void toggleDuringOpenAndIgnoreStaleCallbacksAfterStop() throws Exception {
        Fake old = select();
        player.control("playpause");
        old.prepared.run();
        assertEquals(0, old.starts);
        command("stop");
        command("play");
        assertEquals(1, old.releases);
        old.failed.run();
        old.ended.run();
        Fake current = attempts.get(1);
        player.control("pause");
        command("play");
        current.prepared.run();
        assertEquals(1, current.starts);
        current.ended.run();
        current.failed.run();
        assertEquals(1, current.releases);
        assertEquals(0, errors);
        assertTrue(Wire.parse(messages.get(1)).get("ended").getAsBoolean());
    }

    @Test public void invalidControlsAndSeekValuesAreIgnored() throws Exception {
        Fake fake = select();
        seek("2");
        fake.prepared.run();
        for (String value : List.of("null", "true", "[]", "[1]", "{}", "\"1\"", "\"NaN\"",
                "-0.0001", "12.3451", "1e20")) seek(value);
        for (String event : List.of("{}", "{\"command\":[]}", "{\"command\":\"stop\"}",
                "{\"command\":\"pause\",\"id\":\"other\"}", "{\"command\":\"seek\",\"id\":\"selected\"}"))
            player.command(Wire.parse(event));
        assertFalse(player.control("next"));
        assertFalse(player.control(null));
        seek("0");
        seek("1.001");
        seek("12.345");
        fake.duration = -1;
        seek("0");
        assertEquals(List.of(0, 1001, 12345), fake.seeks);
        assertEquals(0, fake.pauses + fake.releases + errors);
    }

    @Test public void expiryDuringPrepareAndRevocationDuringPlaybackCancelCallbacks() throws Exception {
        Fake pending = select();
        now += 3600000;
        player.tick(bridge);
        pending.prepared.run();
        pending.failed.run();
        assertEquals(1, pending.releases);
        assertEquals(0, pending.starts);
        assertFalse(player.control("play"));
        Fake playing = select();
        playing.prepared.run();
        bridge.revokeAll();
        player.tick(bridge);
        assertEquals(1, playing.releases);
        assertEquals(0, errors);
        assertEquals(2, messages.size());
    }

    @Test public void nativeStateRaceReportsOneErrorAndReleases() throws Exception {
        for (String action : List.of("start", "pause", "seek", "tick", "error")) {
            Fake fake = select();
            if (!action.equals("start")) fake.prepared.run();
            fake.invalid = true;
            switch (action) {
                case "start": fake.prepared.run(); break;
                case "pause": command("pause"); break;
                case "seek": seek("1"); break;
                case "tick": player.tick(bridge); break;
                case "error": fake.failed.run(); break;
            }
            fake.failed.run();
            fake.ended.run();
            assertEquals(1, fake.releases);
            assertFalse(player.control("play"));
            assertEquals(attempts.size(), errors);
            assertEquals("stream", Wire.string(Wire.parse(messages.get(messages.size() - 1)), "error"));
            bridge.revokeAll();
        }
    }
}
