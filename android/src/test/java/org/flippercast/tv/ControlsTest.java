package org.flippercast.tv;

import org.junit.Test;
import static android.view.KeyEvent.*;
import static org.junit.Assert.assertEquals;

public class ControlsTest {
    @Test public void padDirectionsAreSeparateFromRemoteInput() throws Exception {
        var messages = new java.util.ArrayList<String>();
        Controls controls = new Controls(messages::add);
        controls.moveFocus("left");
        assertEquals(1, messages.size());
        var event = Wire.parse(messages.get(0));
        assertEquals("padFocus", Wire.string(event, "type"));
        assertEquals("left", Wire.string(event, "key"));
    }

    @Test public void remoteAndControllerAliases() {
        assertEquals("ok", Controls.key(KEYCODE_DPAD_CENTER));
        assertEquals("ok", Controls.key(KEYCODE_BUTTON_A));
        assertEquals("back", Controls.key(KEYCODE_BUTTON_B));
        assertEquals("back", Controls.key(KEYCODE_BACK));
        assertEquals("menu", Controls.key(KEYCODE_BUTTON_START));
        assertEquals("menu", Controls.key(KEYCODE_MENU));
        assertEquals("left", Controls.key(KEYCODE_DPAD_LEFT));
        assertEquals("up", Controls.key(KEYCODE_DPAD_UP));
        assertEquals("down", Controls.key(KEYCODE_DPAD_DOWN));
        assertEquals("right", Controls.key(KEYCODE_DPAD_RIGHT));
    }

    @Test public void mediaRoutingLeavesVolumeAndHomeToSystem() {
        assertEquals("playpause", Controls.key(KEYCODE_MEDIA_PLAY_PAUSE));
        assertEquals("play", Controls.key(KEYCODE_MEDIA_PLAY));
        assertEquals("pause", Controls.key(KEYCODE_MEDIA_PAUSE));
        assertEquals("next", Controls.key(KEYCODE_MEDIA_NEXT));
        assertEquals("previous", Controls.key(KEYCODE_MEDIA_PREVIOUS));
        assertEquals("", Controls.key(KEYCODE_VOLUME_UP));
        assertEquals("", Controls.key(KEYCODE_HOME));
    }
}
